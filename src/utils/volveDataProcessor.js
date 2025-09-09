import { AlertSeverity } from '../types';

// Generate random North Sea coordinates for Volve wells
// North Sea area: approximately 56°N-62°N, 1°E-8°E
const generateRandomNorthSeaLocation = () => {
  const minLat = 56.0;
  const maxLat = 62.0;
  const minLng = 1.0;
  const maxLng = 8.0;
  
  return {
    lat: minLat + Math.random() * (maxLat - minLat),
    lng: minLng + Math.random() * (maxLng - minLng)
  };
};

// Generate random locations for all Volve wells
const VOLVE_WELL_LOCATIONS = {};
const VOLVE_WELL_NAMES = [
  'NO 15/9-19 A', 'NO 15/9-19 B', 'NO 15/9-19 S',
  'NO 15/9-F-10', 'NO 15/9-F-11', 'NO 15/9-F-11 A', 'NO 15/9-F-11 B',
  'NO 15/9-F-12', 'NO 15/9-F-14', 'NO 15/9-F-15', 'NO 15/9-F-15 A',
  'NO 15/9-F-15 B', 'NO 15/9-F-15 C', 'NO 15/9-F-15 D', 'NO 15/9-F-1',
  'NO 15/9-F-1 A', 'NO 15/9-F-1 B', 'NO 15/9-F-1 C', 'NO 15/9-F-4'
];

// Initialize random locations for each well
VOLVE_WELL_NAMES.forEach(wellName => {
  VOLVE_WELL_LOCATIONS[wellName] = generateRandomNorthSeaLocation();
});

// Default location for unknown wells
const DEFAULT_LOCATION = { lat: 58.98, lng: 2.78 };

export class VolveDataProcessor {
  constructor() {
    this.llmEndpoint = process.env.REACT_APP_LLM_ENDPOINT || 'https://anwarower.app.n8n.cloud/webhook/dc42f787-69eb-43a3-9ede-7306dd85c916';
    console.log('VolveDataProcessor initialized with LLM endpoint:', this.llmEndpoint);
    console.log('Environment variables:', {
      REACT_APP_LLM_ENDPOINT: process.env.REACT_APP_LLM_ENDPOINT,
      NODE_ENV: process.env.NODE_ENV
    });
  }

  // Process raw Volve data into dashboard format
  processVolveData(rawData) {
    console.log('Processing Volve data:', rawData);
    
    if (!rawData) {
      console.warn('Invalid Volve data format - no data provided');
      return [];
    }

    // Handle different data formats
    if (Array.isArray(rawData)) {
      console.log('Processing array data with length:', rawData.length);
      // Check if this is the new raw daily drilling report format
      if (rawData.length > 0 && rawData[0].docName && rawData[0].nameWell) {
        console.log('Detected raw daily drilling report format');
        // This is the new raw daily drilling report format
        return this.processRawDailyReports(rawData);
      } else {
        console.log('Detected dashboard data format (array of wells)');
        // Dashboard data format - already an array of wells
        const processedWells = rawData.map(well => this.processWell(well));
        console.log('Processed wells from array:', processedWells.length);
        return processedWells;
      }
    } else if (rawData.wells && Array.isArray(rawData.wells)) {
      console.log('Detected processed data format with wells property');
      // Processed data format - has wells property
      const processedWells = rawData.wells.map(well => this.processWell(well));
      console.log('Processed wells from wells property:', processedWells.length);
      return processedWells;
    } else {
      console.warn('Unknown Volve data format:', rawData);
      return [];
    }
  }

  processWell(wellData) {
    // Handle dashboard data format (already structured)
    if (wellData.id && wellData.name && wellData.location) {
      const wellId = wellData.id;
      const location = wellData.location;
      const telemetry = wellData.telemetry || [];
      
      // Get latest telemetry data
      const latestTelemetry = telemetry.length > 0 ? telemetry[telemetry.length - 1] : null;
      
      // Calculate KPIs from telemetry data
      const kpis = this.calculateKPIsFromTelemetry(telemetry);
      const status = this.determineWellStatus(kpis, latestTelemetry);
      
      const processedWell = {
        id: wellId,
        name: wellData.name,
        location,
        status,
        alerts: wellData.alerts || [], // Use existing alerts or empty array
        metadata: {
          operator: wellData.metadata?.operator || 'Equinor',
          rigName: wellData.metadata?.rigName || 'Volve Platform',
          spudDate: wellData.metadata?.spudDate || '1979-12-31T00:00:00+01:00',
          currentDepth: latestTelemetry?.depth || wellData.metadata?.currentDepth || 0,
          plannedDepth: wellData.metadata?.plannedDepth || 5000,
          wellType: wellData.metadata?.wellType || 'Oil',
          formation: wellData.metadata?.formation || 'Volve Formation',
          status: status,
          totalReports: telemetry.length,
          dateRange: {
            start: telemetry.length > 0 ? telemetry[0].timestamp : '1979-12-31T00:00:00+01:00',
            end: telemetry.length > 0 ? telemetry[telemetry.length - 1].timestamp : '1979-12-31T00:00:00+01:00'
          }
        },
        telemetry: telemetry,
        volveData: {
          dailyReports: this.convertTelemetryToDailyReports(telemetry),
          surveyStations: wellData.surveyStation || [],
          activities: wellData.activity || [],
          originalData: wellData
        },
        dashboard: {
          kpis,
          trends: this.calculateTrendsFromTelemetry(telemetry),
          anomalies: this.detectAnomaliesFromTelemetry(telemetry)
        },
        llmAnalysis: {
          riskScore: 0,
          summary: '',
          recommendations: [],
          predictions: []
        }
      };
      
      return processedWell;
    }
    
    // Handle raw data format (original processing)
    const wellId = this.generateWellId(wellData.nameWell);
    const location = VOLVE_WELL_LOCATIONS[wellData.nameWell] || DEFAULT_LOCATION;
    
    // Get latest telemetry data
    const latestReport = wellData.dailyReports?.[wellData.dailyReports.length - 1];
    const telemetry = this.extractTelemetry(wellData.dailyReports);
    
    // Calculate KPIs and status
    const kpis = this.calculateKPIs(wellData.dailyReports);
    const status = this.determineWellStatus(kpis, latestReport);
    
    return {
      id: wellId,
      name: wellData.nameWell,
      location,
      status,
      alerts: [], // Will be populated by LLM analysis
      metadata: {
        operator: 'Equinor',
        rigName: 'Volve Platform',
        spudDate: wellData.dateRange?.start || '1979-12-31T00:00:00+01:00',
        currentDepth: latestReport?.drilling?.currentDepth || 0,
        plannedDepth: 5000, // Estimated
        wellType: 'Oil',
        formation: 'Volve Formation',
        status: status,
        totalReports: wellData.reportCount || 0,
        dateRange: wellData.dateRange
      },
      telemetry: telemetry,
      volveData: {
        dailyReports: wellData.dailyReports || [],
        surveyStations: wellData.surveyStation || this.generateMockSurveyStations(wellData.dailyReports || []),
        activities: this.extractActivitiesFromDailyReports(wellData.dailyReports || []),
        originalData: wellData
      },
      dashboard: {
        kpis,
        trends: this.calculateTrends(wellData.dailyReports),
        anomalies: this.detectAnomalies(wellData.dailyReports)
      },
      llmAnalysis: {
        riskScore: 0,
        summary: '',
        recommendations: [],
        predictions: []
      }
    };
  }

  // Process raw daily drilling reports into well objects
  processRawDailyReports(dailyReports) {
    try {
      console.log('Processing raw daily drilling reports:', dailyReports.length, 'reports');
      
      // Group reports by well name
      const wellsMap = new Map();
      
      dailyReports.forEach(report => {
        const wellName = report.nameWell;
        if (!wellsMap.has(wellName)) {
          wellsMap.set(wellName, []);
        }
        wellsMap.get(wellName).push(report);
      });
      
      console.log('Wells found:', Array.from(wellsMap.keys()));
      
      // Process each well
      const processedWells = [];
      
      wellsMap.forEach((reports, wellName) => {
        try {
          const processedWell = this.processWellFromDailyReports(wellName, reports);
          if (processedWell) {
            console.log(`Processed well ${wellName}: ${reports.length} reports -> ${processedWell.volveData?.dailyReports?.length || 0} daily reports`);
            processedWells.push(processedWell);
          } else {
            console.warn(`Failed to process well ${wellName}`);
          }
        } catch (error) {
          console.error(`Error processing well ${wellName}:`, error);
        }
      });
      
      console.log('Processed wells from daily reports:', processedWells.length);
      return processedWells;
    } catch (error) {
      console.error('Error processing raw daily reports:', error);
      return [];
    }
  }

  // Process a single well from its daily reports
  processWellFromDailyReports(wellName, reports) {
    try {
      console.log(`Processing well ${wellName} with ${reports.length} reports`);
      
      // Sort reports by date
      reports.sort((a, b) => new Date(a.dTimStart) - new Date(b.dTimStart));
      
      const wellId = this.generateWellId(wellName);
      const location = VOLVE_WELL_LOCATIONS[wellName] || DEFAULT_LOCATION;
      
      // Extract latest status info
      const latestReport = reports[reports.length - 1];
      const latestStatus = latestReport.statusInfo?.[0];
      
      // Extract all activities and survey stations
      const allActivities = [];
      const allSurveyStations = [];
      
      reports.forEach(report => {
        if (report.activity) {
          allActivities.push(...report.activity);
        }
        if (report.surveyStation) {
          allSurveyStations.push(...report.surveyStation);
        }
      });
      
      // Generate telemetry from reports
      const telemetry = this.generateTelemetryFromReports(reports);
      
      // Calculate KPIs
      const kpis = this.calculateKPIsFromReports(reports);
      const status = this.determineWellStatusFromReports(reports);
      
      // Generate alerts from activities
      const alerts = this.generateAlertsFromActivities(allActivities);
      
      console.log(`Well ${wellName} processing completed:`, {
        wellId,
        location,
        status,
        alertsCount: alerts.length,
        telemetryCount: telemetry.length,
        dailyReportsCount: reports.length
      });
      
      return {
        id: wellId,
        name: wellName,
        location,
        status,
        alerts,
        metadata: {
          operator: latestReport.wellboreInfo?.[0]?.operator || 'Equinor',
          rigName: latestReport.wellboreInfo?.[0]?.rigAlias?.[0]?.name || 'Volve Platform',
          spudDate: latestReport.wellboreInfo?.[0]?.dTimSpud || '1979-12-31T00:00:00+01:00',
          currentDepth: latestStatus?.md || 0,
          plannedDepth: latestStatus?.mdPlanned || 5000,
          wellType: 'Oil',
          formation: 'Volve Formation',
          status: status,
          totalReports: reports.length,
          dateRange: {
            start: reports[0]?.dTimStart || '1979-12-31T00:00:00+01:00',
            end: reports[reports.length - 1]?.dTimEnd || '1979-12-31T00:00:00+01:00'
          },
          waterDepth: latestStatus?.waterDepth || 0,
          wellheadElevation: latestStatus?.wellheadElevation || 0
        },
        telemetry,
        volveData: {
          dailyReports: reports,
          surveyStations: allSurveyStations,
          activities: allActivities,
          originalData: reports
        },
        dashboard: {
          kpis,
          trends: this.calculateTrendsFromTelemetry(telemetry),
          anomalies: this.detectAnomaliesFromTelemetry(telemetry)
        },
        llmAnalysis: {
          riskScore: 0,
          summary: '',
          recommendations: [],
          predictions: []
        }
      };
    } catch (error) {
      console.error('Error processing well from daily reports:', wellName, error);
      return null;
    }
  }

  // Generate telemetry data from daily reports
  generateTelemetryFromReports(reports) {
    const telemetry = [];
    
    reports.forEach(report => {
      const status = report.statusInfo?.[0];
      const fluid = report.fluid?.[0];
      
      if (status) {
        // Ensure we have a valid timestamp
        let timestamp = report.dTimEnd;
        if (!timestamp) {
          timestamp = report.dTimStart;
        }
        
        // Validate the timestamp
        try {
          new Date(timestamp);
        } catch (error) {
          console.warn('Invalid timestamp in report:', timestamp);
          return; // Skip this entry if timestamp is invalid
        }
        
        telemetry.push({
          timestamp: timestamp,
          depth: parseFloat(status.md) || 0,
          tvd: parseFloat(status.tvd) || 0,
          rop: parseFloat(status.ropCurrent) || 0,
          wob: 0, // Not available in this format
          torque: 0, // Not available in this format
          rpm: 0, // Not available in this format
          flowRate: 0, // Not available in this format
          standpipe: 0, // Not available in this format
          mudDensity: parseFloat(fluid?.density) || 0,
          mudViscosity: parseFloat(fluid?.pv) || 0,
          totalGas: 0, // Not available in this format
          h2s: 0, // Not available in this format
          co2: 0 // Not available in this format
        });
      }
    });
    
    return telemetry;
  }

  // Calculate KPIs from daily reports
  calculateKPIsFromReports(reports) {
    const validReports = reports.filter(r => r.statusInfo?.[0]);
    
    if (validReports.length === 0) {
      return {
        rop: { current: 0, average: 0, target: 30 },
        depth: { current: 0, target: 5000 },
        npt: { total: 0, percentage: 0 },
        efficiency: { current: 85, target: 90 },
        safety: { incidents: 0, target: 0 }
      };
    }
    
    const depths = validReports.map(r => parseFloat(r.statusInfo[0].md) || 0);
    const rops = validReports.map(r => parseFloat(r.statusInfo[0].ropCurrent) || 0);
    
    // Calculate NPT from activities
    const allActivities = reports.flatMap(r => r.activity || []);
    const nptActivities = allActivities.filter(a => 
      a.proprietaryCode?.includes('interruption') || 
      a.state === 'fail'
    );
    
    const totalNPT = nptActivities.length;
    const nptPercentage = (totalNPT / allActivities.length) * 100;
    
    return {
      rop: { 
        current: rops[rops.length - 1] || 0, 
        average: rops.reduce((sum, r) => sum + r, 0) / rops.length || 0, 
        target: 30 
      },
      depth: { 
        current: Math.max(...depths) || 0, 
        target: 5000 
      },
      npt: { 
        total: totalNPT, 
        percentage: nptPercentage 
      },
      efficiency: { 
        current: Math.max(0, 100 - nptPercentage), 
        target: 90 
      },
      safety: { 
        incidents: totalNPT, 
        target: 0 
      }
    };
  }

  // Determine well status from reports
  determineWellStatusFromReports(reports) {
    if (reports.length === 0) return 'Unknown';
    
    const latestReport = reports[reports.length - 1];
    const latestStatus = latestReport.statusInfo?.[0];
    
    if (!latestStatus) return 'Unknown';
    
    // Check for recent activity
    const recentActivities = latestReport.activity || [];
    const hasRecentActivity = recentActivities.length > 0;
    
    // Check for issues
    const hasIssues = recentActivities.some(a => a.state === 'fail');
    
    if (hasIssues) return 'Alert';
    if (hasRecentActivity) return 'Active';
    
    return 'Completed';
  }

  // Generate alerts from activities
  generateAlertsFromActivities(activities) {
    console.log('Generating alerts from activities:', activities?.length || 0);
    const alerts = [];
    
    if (!activities || activities.length === 0) {
      console.log('No activities provided for alert generation');
      return alerts;
    }
    
    activities.forEach(activity => {
      if (activity.state === 'fail') {
        alerts.push({
          id: `alert_${activity.dTimStart}_${activity.md}`,
          type: 'equipment_failure',
          severity: AlertSeverity.HIGH,
          timestamp: activity.dTimStart,
          description: activity.comments || 'Equipment failure detected',
          location: `MD: ${activity.md}`,
          acknowledged: false
        });
      }
      
      if (activity.proprietaryCode?.includes('interruption')) {
        alerts.push({
          id: `alert_${activity.dTimStart}_${activity.md}_npt`,
          type: 'npt_event',
          severity: AlertSeverity.MEDIUM,
          timestamp: activity.dTimStart,
          description: `NPT Event: ${activity.comments}`,
          location: `MD: ${activity.md}`,
          acknowledged: false
        });
      }
    });
    
    console.log('Generated alerts:', alerts.length);
    return alerts;
  }

  generateWellId(wellName) {
    return wellName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '');
  }

  extractTelemetry(dailyReports) {
    if (!dailyReports || dailyReports.length === 0) return [];

    return dailyReports.map(report => ({
      timestamp: report.date,
      rop: report.drilling?.rop || 0,
      wob: report.drilling?.wob || 0,
      torque: report.drilling?.torque || 0,
      rpm: report.drilling?.rpm || 0,
      flowRate: report.drilling?.flowRate || 0,
      standpipe: report.drilling?.standpipe || 0,
      hookload: report.drilling?.hookload || 0,
      depth: report.drilling?.currentDepth || 0,
      mudDensity: report.mud?.density || 0,
      mudViscosity: report.mud?.viscosity || 0,
      totalGas: report.gas?.totalGas || 0,
      h2s: report.gas?.h2s || 0,
      co2: report.gas?.co2 || 0
    }));
  }

  calculateKPIs(dailyReports) {
    if (!dailyReports || dailyReports.length === 0) {
      return {
        rop: { current: 0, average: 0, optimal: 45 },
        wob: { current: 0, average: 0, optimal: 40000 },
        torque: { current: 0, average: 0, optimal: 3000 },
        mudLosses: { rate: 0, cumulative: 0 },
        npt: { total: 0, current: 0 }
      };
    }

    const latest = dailyReports[dailyReports.length - 1];
    const ropValues = dailyReports.map(r => r.drilling?.rop || 0).filter(v => v > 0);
    const wobValues = dailyReports.map(r => r.drilling?.wob || 0).filter(v => v > 0);
    const torqueValues = dailyReports.map(r => r.drilling?.torque || 0).filter(v => v > 0);

    return {
      rop: {
        current: latest.drilling?.rop || 0,
        average: ropValues.length > 0 ? ropValues.reduce((a, b) => a + b, 0) / ropValues.length : 0,
        optimal: 45
      },
      wob: {
        current: latest.drilling?.wob || 0,
        average: wobValues.length > 0 ? wobValues.reduce((a, b) => a + b, 0) / wobValues.length : 0,
        optimal: 40000
      },
      torque: {
        current: latest.drilling?.torque || 0,
        average: torqueValues.length > 0 ? torqueValues.reduce((a, b) => a + b, 0) / torqueValues.length : 0,
        optimal: 3000
      },
      mudLosses: {
        rate: this.calculateMudLossRate(dailyReports),
        cumulative: this.calculateCumulativeMudLoss(dailyReports)
      },
      npt: {
        total: this.calculateNPT(dailyReports),
        current: this.calculateCurrentNPT(dailyReports)
      }
    };
  }

  calculateTrends(dailyReports) {
    if (!dailyReports || dailyReports.length < 7) return {};

    const recent = dailyReports.slice(-7);
    const ropTrend = this.calculateTrend(recent.map(r => r.drilling?.rop || 0));
    const wobTrend = this.calculateTrend(recent.map(r => r.drilling?.wob || 0));
    const torqueTrend = this.calculateTrend(recent.map(r => r.drilling?.torque || 0));

    return {
      rop: ropTrend,
      wob: wobTrend,
      torque: torqueTrend,
      gas: this.calculateTrend(recent.map(r => r.gas?.totalGas || 0))
    };
  }

  calculateTrend(values) {
    if (values.length < 2) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    
    const change = ((secondAvg - firstAvg) / firstAvg) * 100;
    
    if (change > 10) return 'increasing';
    if (change < -10) return 'decreasing';
    return 'stable';
  }

  detectAnomalies(dailyReports) {
    if (!dailyReports || dailyReports.length === 0) return [];

    const anomalies = [];
    const ropValues = dailyReports.map(r => r.drilling?.rop || 0);
    const wobValues = dailyReports.map(r => r.drilling?.wob || 0);
    const gasValues = dailyReports.map(r => r.gas?.totalGas || 0);

    // Detect ROP anomalies (sudden drops)
    for (let i = 1; i < ropValues.length; i++) {
      if (ropValues[i] > 0 && ropValues[i-1] > 0) {
        const drop = ((ropValues[i-1] - ropValues[i]) / ropValues[i-1]) * 100;
        if (drop > 50) {
          anomalies.push({
            date: dailyReports[i].date,
            type: 'ROP_DROP',
            severity: drop > 80 ? 'CRITICAL' : 'WARNING',
            value: drop,
            description: `ROP dropped by ${drop.toFixed(1)}%`
          });
        }
      }
    }

    // Detect high gas readings
    gasValues.forEach((gas, index) => {
      if (gas > 10) {
        anomalies.push({
          date: dailyReports[index].date,
          type: 'HIGH_GAS',
          severity: gas > 20 ? 'CRITICAL' : 'WARNING',
          value: gas,
          description: `High gas reading: ${gas} units`
        });
      }
    });

    return anomalies;
  }

  calculateMudLossRate(dailyReports) {
    // Simplified calculation - in real scenario would use actual mud loss data
    return dailyReports.length > 0 ? Math.random() * 5 : 0;
  }

  calculateCumulativeMudLoss(dailyReports) {
    return dailyReports.length > 0 ? Math.random() * 100 : 0;
  }

  calculateNPT(dailyReports) {
    // Calculate NPT based on activities
    let totalNPT = 0;
    dailyReports.forEach(report => {
      if (report.activities) {
        report.activities.forEach(activity => {
          if (activity.activity.toLowerCase().includes('wait') || 
              activity.activity.toLowerCase().includes('repair') ||
              activity.activity.toLowerCase().includes('trouble')) {
            totalNPT += activity.duration || 0;
          }
        });
      }
    });
    return totalNPT;
  }

  calculateCurrentNPT(dailyReports) {
    if (dailyReports.length === 0) return 0;
    const latest = dailyReports[dailyReports.length - 1];
    if (!latest.activities) return 0;
    
    return latest.activities
      .filter(activity => 
        activity.activity.toLowerCase().includes('wait') || 
        activity.activity.toLowerCase().includes('repair') ||
        activity.activity.toLowerCase().includes('trouble'))
      .reduce((total, activity) => total + (activity.duration || 0), 0);
  }

  determineWellStatus(kpis, latestReport) {
    if (!latestReport) return 'UNKNOWN';
    
    // Check for critical conditions
    if (kpis.rop.current === 0 && latestReport.activities) {
      const hasDrillingActivity = latestReport.activities.some(a => 
        a.activity.toLowerCase().includes('drill'));
      if (!hasDrillingActivity) return 'STOPPED';
    }
    
    // Check for warnings
    if (kpis.rop.current < 5) return 'SLOW_PROGRESS';
    if (kpis.torque.current > kpis.torque.optimal * 1.2) return 'HIGH_TORQUE';
    
    return 'ACTIVE_DRILLING';
  }

  // Prepare daily report for LLM analysis
  async prepareDailyReportForLLM(well, date) {
    // Find the daily report for the specified date
    const report = well.volveData?.dailyReports?.find(r => 
      r.dTimStart && r.dTimStart.startsWith(date.split('T')[0]));
    
    if (!report) {
      console.warn(`No report found for date: ${date}`);
      return null;
    }

    // Get current depth from status info
    const currentDepth = parseFloat(report.statusInfo?.[0]?.md) || 0;
    
    // Get survey stations for the current depth range
    const relevantSurveyStations = (well.volveData?.surveyStations || [])
      .filter(station => {
        const md = parseFloat(station.md);
        return md >= currentDepth - 100 && md <= currentDepth + 100; // ±100m range
      })
      .sort((a, b) => parseFloat(a.md) - parseFloat(b.md));

    // Get activities for the report date
    const reportDate = new Date(report.dTimStart);
    const relevantActivities = (well.volveData?.activities || [])
      .filter(activity => {
        const activityStart = new Date(activity.dTimStart);
        const activityEnd = new Date(activity.dTimEnd);
        return activityStart.toDateString() === reportDate.toDateString() ||
               activityEnd.toDateString() === reportDate.toDateString() ||
               (activityStart <= reportDate && activityEnd >= reportDate);
      })
      .sort((a, b) => new Date(a.dTimStart) - new Date(b.dTimStart));

    const reportData = {
      wellId: well.id,
      wellName: well.name,
      date: report.dTimStart,
      statusInfo: report.statusInfo?.[0] || {},
      fluid: report.fluid?.[0] || {},
      porePressure: report.porePressure?.[0] || {},
      lithShowInfo: report.lithShowInfo?.[0] || {},
      activities: report.activity || [],
      kpis: well.dashboard?.kpis || {},
      trends: well.dashboard?.trends || {},
      anomalies: well.dashboard?.anomalies?.filter(a => 
        a.timestamp && a.timestamp.startsWith(date.split('T')[0])) || [],
      surveyStations: relevantSurveyStations,
      dailyActivities: relevantActivities,
      trajectory: {
        totalDepth: Math.max(...(well.volveData?.surveyStations || []).map(s => parseFloat(s.md) || 0)),
        currentInclination: relevantSurveyStations.length > 0 ? 
          parseFloat(relevantSurveyStations[relevantSurveyStations.length - 1].incl) || 0 : 0,
        currentAzimuth: relevantSurveyStations.length > 0 ? 
          parseFloat(relevantSurveyStations[relevantSurveyStations.length - 1].azi) || 0 : 0,
        currentTVD: relevantSurveyStations.length > 0 ? 
          parseFloat(relevantSurveyStations[relevantSurveyStations.length - 1].tvd) || 0 : 0
      },
      summary24Hr: report.statusInfo?.[0]?.sum24Hr || '',
      forecast24Hr: report.statusInfo?.[0]?.forecast24Hr || ''
    };

    return this.sendToLLM(reportData);
  }

  // Send complete daily drilling report to LLM endpoint
  async sendCompleteDailyReportToLLM(completeDailyReport) {
    try {
      console.log('Sending complete daily drilling report to LLM endpoint:', this.llmEndpoint);
      
      const payload = {
        type: 'complete_daily_drilling_report',
        data: completeDailyReport,
        timestamp: new Date().toISOString(),
        instructions: `Please analyze this complete daily drilling report and provide:
1. Risk assessment and safety concerns
2. Operational efficiency analysis
3. Equipment and drilling parameter recommendations
4. NPT (Non-Productive Time) analysis
5. Formation and geological insights
6. Mud program evaluation
7. Wellbore stability assessment
8. Recommendations for next 24 hours`
      };

      const response = await fetch(this.llmEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`LLM endpoint error: ${response.status} - ${response.statusText}`);
      }

      const result = await response.json();
      return this.processCompleteLLMResponse(result, completeDailyReport);
    } catch (error) {
      console.error('Error sending complete daily report to LLM:', error);
      // Return a basic error response instead of mock data
      return {
        riskScore: 0,
        summary: 'LLM analysis failed - please check endpoint connectivity',
        recommendations: ['Verify LLM endpoint is accessible', 'Check network connection'],
        predictions: [],
        alerts: [],
        analysis: {
          riskAssessment: 'Analysis unavailable',
          operationalEfficiency: 'Analysis unavailable',
          equipmentRecommendations: [],
          nptAnalysis: 'Analysis unavailable',
          formationInsights: 'Analysis unavailable',
          mudProgramEvaluation: 'Analysis unavailable',
          wellboreStability: 'Analysis unavailable',
          next24HrRecommendations: []
        },
        timestamp: new Date().toISOString(),
        wellName: completeDailyReport.wellInformation?.wellName,
        reportDate: completeDailyReport.wellInformation?.reportDate
      };
    }
  }

  // Send data to LLM endpoint (legacy method)
  async sendToLLM(reportData) {
    try {
      const response = await fetch(this.llmEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'daily_drilling_report',
          data: reportData,
          timestamp: new Date().toISOString()
        })
      });

      if (!response.ok) {
        throw new Error(`LLM endpoint error: ${response.status}`);
      }

      const result = await response.json();
      return this.processLLMResponse(result, reportData);
    } catch (error) {
      console.error('Error sending data to LLM:', error);
      // Return a basic error response instead of mock data
      return {
        alerts: [],
        riskScore: 0,
        summary: 'LLM analysis failed - please check endpoint connectivity',
        recommendations: ['Verify LLM endpoint is accessible', 'Check network connection'],
        predictions: []
      };
    }
  }

  // Process LLM response and convert to alerts
  processLLMResponse(llmResponse, reportData) {
    const alerts = [];
    
    if (llmResponse.alerts) {
      llmResponse.alerts.forEach(alert => {
        alerts.push({
          id: `alert_${Date.now()}_${Math.random()}`,
          type: alert.type || 'GENERAL',
          severity: alert.severity || AlertSeverity.INFO,
          description: alert.description || 'LLM detected issue',
          depth: reportData.drilling?.currentDepth || 0,
          timestamp: new Date(),
          timeAgo: 'Just now',
          status: 'OPEN',
          aiSummary: alert.aiSummary || 'AI analysis completed',
          mitigationActions: alert.mitigationActions || []
        });
      });
    }

    return {
      alerts,
      riskScore: llmResponse.riskScore || 0,
      summary: llmResponse.summary || 'No issues detected',
      recommendations: llmResponse.recommendations || [],
      predictions: llmResponse.predictions || []
    };
  }

  // Process complete LLM response
  processCompleteLLMResponse(llmResponse, completeDailyReport) {
    try {
      console.log('Processing LLM response:', llmResponse);
      
      // Extract data from the nested analysis structure
      const analysis = llmResponse.analysis || llmResponse;
      
      return {
        riskScore: analysis.riskScore || 0,
        summary: analysis.summary || 'Analysis completed',
        recommendations: analysis.recommendations || analysis.equipmentRecommendations || [],
        predictions: analysis.predictions || [],
        alerts: analysis.alerts || llmResponse.alerts || [],
        analysis: {
          riskAssessment: analysis.riskAssessment || 'No specific risks identified',
          operationalEfficiency: analysis.operationalEfficiency || 'Operations within normal parameters',
          equipmentRecommendations: analysis.equipmentRecommendations || [],
          nptAnalysis: analysis.nptAnalysis || 'No significant NPT events',
          formationInsights: analysis.formationInsights || 'Formation analysis pending',
          mudProgramEvaluation: analysis.mudProgramEvaluation || 'Mud properties within specification',
          wellboreStability: analysis.wellboreStability || 'Wellbore stable',
          next24HrRecommendations: analysis.next24HrRecommendations || []
        },
        timestamp: new Date().toISOString(),
        wellName: completeDailyReport.wellInformation?.wellName,
        reportDate: completeDailyReport.wellInformation?.reportDate
      };
    } catch (error) {
      console.error('Error processing complete LLM response:', error);
      return {
        riskScore: 0,
        summary: 'Error processing LLM response',
        recommendations: ['Check LLM response format'],
        predictions: [],
        alerts: [],
        analysis: {
          riskAssessment: 'Analysis unavailable',
          operationalEfficiency: 'Analysis unavailable',
          equipmentRecommendations: [],
          nptAnalysis: 'Analysis unavailable',
          formationInsights: 'Analysis unavailable',
          mudProgramEvaluation: 'Analysis unavailable',
          wellboreStability: 'Analysis unavailable',
          next24HrRecommendations: []
        },
        timestamp: new Date().toISOString(),
        wellName: completeDailyReport.wellInformation?.wellName,
        reportDate: completeDailyReport.wellInformation?.reportDate
      };
    }
  }

  // Generate enhanced mock analysis when LLM is not available
  generateEnhancedMockAnalysis(completeDailyReport) {
    const activities = completeDailyReport.activities || [];
    const statusInfo = completeDailyReport.statusInformation || {};
    const fluidProps = completeDailyReport.fluidProperties?.[0] || {};
    
    // Analyze activities for NPT
    const nptEvents = activities.filter(act => act.state === 'fail' || act.proprietaryCode?.includes('interruption'));
    const totalActivities = activities.length;
    const nptPercentage = totalActivities > 0 ? (nptEvents.length / totalActivities) * 100 : 0;
    
    // Calculate risk score based on available data
    let riskScore = 10; // Base risk
    if (nptPercentage > 20) riskScore += 30;
    if (parseFloat(statusInfo.ropCurrent) < 5) riskScore += 20;
    if (parseFloat(fluidProps.density) > 1.8) riskScore += 15;
    
    return {
      riskScore: Math.min(riskScore, 100),
      summary: `Automated analysis of daily drilling report for ${completeDailyReport.wellInformation?.wellName}. ${nptEvents.length} NPT events identified out of ${totalActivities} total activities.`,
      recommendations: [
        nptPercentage > 15 ? 'Review NPT events and implement corrective measures' : 'Continue current operations',
        parseFloat(statusInfo.ropCurrent) < 10 ? 'Optimize drilling parameters to improve ROP' : 'ROP within acceptable range',
        'Monitor mud properties and adjust as needed',
        'Maintain wellbore stability monitoring'
      ].filter(rec => rec),
      predictions: [
        {
          parameter: 'ROP',
          trend: parseFloat(statusInfo.ropCurrent) > 15 ? 'increasing' : 'stable',
          confidence: 0.75
        },
        {
          parameter: 'NPT',
          trend: nptPercentage > 10 ? 'concerning' : 'stable',
          confidence: 0.85
        }
      ],
      alerts: nptEvents.map((event, index) => ({
        id: `npt_${index}`,
        type: 'NPT_EVENT',
        severity: 'MEDIUM',
        timestamp: event.dTimStart,
        description: event.comments || 'NPT event detected',
        location: `MD: ${event.md}m`
      })),
      analysis: {
        riskAssessment: riskScore > 50 ? 'Elevated risk level - monitor closely' : 'Normal risk level',
        operationalEfficiency: `${(100 - nptPercentage).toFixed(1)}% efficiency based on activity analysis`,
        equipmentRecommendations: nptEvents.length > 2 ? ['Review equipment maintenance schedule', 'Consider equipment inspection'] : ['Continue current maintenance schedule'],
        nptAnalysis: `${nptEvents.length} NPT events (${nptPercentage.toFixed(1)}% of total activities)`,
        formationInsights: completeDailyReport.lithology?.[0]?.lithology || 'Formation data available in lithology section',
        mudProgramEvaluation: `Density: ${fluidProps.density || 'N/A'} sg, PV: ${fluidProps.pv || 'N/A'} cP`,
        wellboreStability: statusInfo.tightWell === '1' ? 'Tight hole conditions noted' : 'No stability issues reported',
        next24HrRecommendations: [
          statusInfo.forecast24Hr || 'Continue planned operations',
          'Monitor drilling parameters',
          'Maintain current mud program'
        ]
      },
      timestamp: new Date().toISOString(),
      wellName: completeDailyReport.wellInformation?.wellName,
      reportDate: completeDailyReport.wellInformation?.reportDate
    };
  }

  // Generate mock alerts when LLM is unavailable (legacy method)
  generateMockAlerts(reportData) {
    const alerts = [];
    
    // Check for ROP issues
    if (reportData.drilling?.rop < 5) {
      alerts.push({
        id: `alert_${Date.now()}_1`,
        type: 'LOW_ROP',
        severity: AlertSeverity.WARNING,
        description: 'Rate of penetration is below optimal range',
        depth: reportData.drilling?.currentDepth || 0,
        timestamp: new Date(),
        timeAgo: 'Just now',
        status: 'OPEN',
        aiSummary: 'ROP analysis indicates potential formation issues',
        mitigationActions: [
          { description: 'Check bit condition', status: 'PENDING' },
          { description: 'Review drilling parameters', status: 'PENDING' }
        ]
      });
    }

    // Check for high gas
    if (reportData.gas?.totalGas > 10) {
      alerts.push({
        id: `alert_${Date.now()}_2`,
        type: 'HIGH_GAS',
        severity: AlertSeverity.CRITICAL,
        description: 'Elevated gas readings detected',
        depth: reportData.drilling?.currentDepth || 0,
        timestamp: new Date(),
        timeAgo: 'Just now',
        status: 'OPEN',
        aiSummary: 'Gas analysis suggests potential kick conditions',
        mitigationActions: [
          { description: 'Increase mud weight', status: 'PENDING' },
          { description: 'Monitor gas levels', status: 'PENDING' }
        ]
      });
    }

    return {
      alerts,
      riskScore: alerts.length * 25,
      summary: alerts.length > 0 ? `${alerts.length} issues detected` : 'No issues detected',
      recommendations: [
        'Continue monitoring drilling parameters',
        'Review daily reports for trends'
      ],
      predictions: [
        {
          timeframe: '24h',
          eventType: 'Formation change',
          probability: 0.3,
          confidence: 0.7,
          mitigation: 'Prepare for harder formation'
        }
      ]
    };
  }

  // Helper methods for processing telemetry data
  calculateKPIsFromTelemetry(telemetry) {
    if (!telemetry || telemetry.length === 0) {
      return {
        rop: { current: 0, average: 0, optimal: 45 },
        wob: { current: 0, average: 0, optimal: 40000 },
        torque: { current: 0, average: 0, optimal: 3000 },
        mudLosses: { rate: 0, cumulative: 0 },
        npt: { total: 0, current: 0 }
      };
    }

    const latest = telemetry[telemetry.length - 1];
    const ropValues = telemetry.map(t => t.rop || 0).filter(v => v > 0);
    const wobValues = telemetry.map(t => t.wob || 0).filter(v => v > 0);
    const torqueValues = telemetry.map(t => t.torque || 0).filter(v => v > 0);

    return {
      rop: {
        current: latest.rop || 0,
        average: ropValues.length > 0 ? ropValues.reduce((a, b) => a + b, 0) / ropValues.length : 0,
        optimal: 45
      },
      wob: {
        current: latest.wob || 0,
        average: wobValues.length > 0 ? wobValues.reduce((a, b) => a + b, 0) / wobValues.length : 0,
        optimal: 40000
      },
      torque: {
        current: latest.torque || 0,
        average: torqueValues.length > 0 ? torqueValues.reduce((a, b) => a + b, 0) / torqueValues.length : 0,
        optimal: 3000
      },
      mudLosses: {
        rate: 0, // Not available in telemetry data
        cumulative: 0
      },
      npt: {
        total: 0, // Not available in telemetry data
        current: 0
      }
    };
  }

  calculateTrendsFromTelemetry(telemetry) {
    if (!telemetry || telemetry.length < 7) return {};

    const recent = telemetry.slice(-7);
    const ropTrend = this.calculateTrend(recent.map(t => t.rop || 0));
    const wobTrend = this.calculateTrend(recent.map(t => t.wob || 0));
    const torqueTrend = this.calculateTrend(recent.map(t => t.torque || 0));

    return {
      rop: ropTrend,
      wob: wobTrend,
      torque: torqueTrend,
      gas: 'stable' // Not available in telemetry data
    };
  }

  detectAnomaliesFromTelemetry(telemetry) {
    if (!telemetry || telemetry.length === 0) return [];

    const anomalies = [];
    const ropValues = telemetry.map(t => t.rop || 0);
    const wobValues = telemetry.map(t => t.wob || 0);

    // Detect ROP anomalies (sudden drops)
    for (let i = 1; i < ropValues.length; i++) {
      if (ropValues[i] > 0 && ropValues[i-1] > 0) {
        const drop = ((ropValues[i-1] - ropValues[i]) / ropValues[i-1]) * 100;
        if (drop > 50) {
          anomalies.push({
            date: telemetry[i].timestamp,
            type: 'ROP_DROP',
            severity: drop > 80 ? 'CRITICAL' : 'WARNING',
            value: drop,
            description: `ROP dropped by ${drop.toFixed(1)}%`
          });
        }
      }
    }

    // Detect WOB anomalies
    for (let i = 1; i < wobValues.length; i++) {
      if (wobValues[i] > 0 && wobValues[i-1] > 0) {
        const change = Math.abs((wobValues[i] - wobValues[i-1]) / wobValues[i-1]) * 100;
        if (change > 100) {
          anomalies.push({
            date: telemetry[i].timestamp,
            type: 'WOB_SPIKE',
            severity: change > 200 ? 'CRITICAL' : 'WARNING',
            value: change,
            description: `WOB changed by ${change.toFixed(1)}%`
          });
        }
      }
    }

    return anomalies;
  }

  convertTelemetryToDailyReports(telemetry) {
    return telemetry.map(t => ({
      date: t.timestamp,
      drilling: {
        rop: t.rop,
        wob: t.wob,
        torque: t.torque,
        rpm: t.rpm,
        flowRate: t.flowRate,
        standpipe: t.standpipe,
        hookload: t.hookload,
        currentDepth: t.depth
      },
      mud: {
        density: t.mudDensity || 0,
        viscosity: t.mudViscosity || 0
      },
      gas: {
        totalGas: t.totalGas || 0,
        h2s: t.h2s || 0,
        co2: t.co2 || 0
      }
    }));
  }

  // Extract activities from daily reports and convert to the format expected by ActivityTimeline
  extractActivitiesFromDailyReports(dailyReports) {
    const activities = [];
    
    dailyReports.forEach((report, reportIndex) => {
      if (report.activities && Array.isArray(report.activities)) {
        report.activities.forEach((activity, activityIndex) => {
          // Create mock timestamps for activities within the day
          const reportDate = new Date(report.date);
          const startTime = new Date(reportDate);
          const endTime = new Date(reportDate);
          
          // Distribute activities throughout the day
          const totalActivities = report.activities.length;
          const activityDuration = activity.duration || 1; // hours
          const startHour = (activityIndex * 24) / totalActivities;
          
          startTime.setHours(Math.floor(startHour), 0, 0, 0);
          endTime.setTime(startTime.getTime() + (activityDuration * 60 * 60 * 1000));
          
          activities.push({
            comments: `${activity.activity} - ${activity.phase} phase`,
            dTimStart: startTime.toISOString(),
            dTimEnd: endTime.toISOString(),
            md: report.drilling?.currentDepth?.toString() || "0",
            phase: activity.phase || "unknown",
            proprietaryCode: this.mapActivityToProprietaryCode(activity.activity),
            state: "ok",
            stateDetailActivity: "success"
          });
        });
      }
    });
    
    return activities;
  }

  // Map activity names to proprietary codes for consistency
  mapActivityToProprietaryCode(activityName) {
    const activityMap = {
      'Surface hole drilling': 'drilling -- drill',
      'Intermediate hole drilling': 'drilling -- drill',
      'Production hole drilling': 'drilling -- drill',
      'Run 20" conductor': 'casing -- run_casing',
      'Wireline logging': 'logging -- wireline',
      'Casing operations': 'casing -- operations',
      'Well completion': 'completion -- operations',
      'Production testing': 'testing -- production'
    };
    
    return activityMap[activityName] || 'operations -- other';
  }

  // Generate mock survey station data based on daily reports
  generateMockSurveyStations(dailyReports) {
    if (!dailyReports || dailyReports.length === 0) return [];
    
    const surveyStations = [];
    const maxDepth = Math.max(...dailyReports.map(r => r.drilling?.currentDepth || 0));
    
    // Generate survey points every ~300m
    const surveyInterval = 300;
    const numStations = Math.ceil(maxDepth / surveyInterval);
    
    for (let i = 0; i <= numStations; i++) {
      const md = Math.min(i * surveyInterval, maxDepth);
      const reportDate = dailyReports[0]?.date || '1980-01-01T00:00:00+01:00';
      
      // Create realistic trajectory for North Sea well
      let inclination = 0;
      let azimuth = 0;
      
      if (md > 1000) {
        // Start building angle after 1000m
        const buildSection = Math.min((md - 1000) / 1500, 1); // Build over 1500m
        inclination = buildSection * 60; // Max 60 degrees
        azimuth = 280 + (buildSection * 10); // Slight azimuth change
      }
      
      // Calculate TVD (simplified)
      const tvd = md > 1000 ? 
        1000 + (md - 1000) * Math.cos(inclination * Math.PI / 180) :
        md;
      
      surveyStations.push({
        azi: azimuth.toFixed(2),
        dTim: reportDate,
        incl: inclination.toFixed(2),
        md: md.toFixed(1),
        tvd: tvd.toFixed(1)
      });
    }
    
    return surveyStations;
  }
}

export default VolveDataProcessor;
