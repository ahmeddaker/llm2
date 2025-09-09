import VolveDataProcessor from '../utils/volveDataProcessor';

class VolveDataLoader {
  constructor() {
    this.processor = new VolveDataProcessor();
    this.cache = new Map();
  }

  async loadVolveData() {
    try {
      // Try to load the processed data first
      const processedData = await this.loadProcessedData();
      if (processedData) {
        return this.processor.processVolveData(processedData);
      }

      // Fallback to dashboard data
      const dashboardData = await this.loadDashboardData();
      if (dashboardData) {
        return this.processor.processVolveData(dashboardData);
      }

      // Fallback to sample data
      const sampleData = await this.loadSampleData();
      if (sampleData) {
        return this.processor.processVolveData(sampleData);
      }

      console.warn('No Volve data found, using empty array');
      return [];
    } catch (error) {
      console.error('Error loading Volve data:', error);
      return [];
    }
  }

  async loadProcessedData() {
    try {
      const response = await fetch('/daily-drilling-report-data.json');
      if (response.ok) {
        const data = await response.json();
        console.log('Loaded raw Volve daily drilling report data:', data);
        return data;
      }
    } catch (error) {
      console.warn('Could not load raw daily drilling report data:', error);
    }
    return null;
  }

  async loadDashboardData() {
    try {
      const response = await fetch('/volve_dashboard_data.json');
      if (response.ok) {
        const data = await response.json();
        return data;
      }
    } catch (error) {
      console.warn('Could not load dashboard data:', error);
    }
    return null;
  }

  async loadSampleData() {
    try {
      const response = await fetch('/volve_sample_data.json');
      if (response.ok) {
        const data = await response.json();
        console.log('Loaded sample Volve data:', data);
        return data;
      }
    } catch (error) {
      console.warn('Could not load sample data:', error);
    }
    return null;
  }

  // Load data for a specific well
  async loadWellData(wellId) {
    if (this.cache.has(wellId)) {
      return this.cache.get(wellId);
    }

    const allData = await this.loadVolveData();
    const wellData = allData.find(well => well.id === wellId);
    
    if (wellData) {
      this.cache.set(wellId, wellData);
    }
    
    return wellData;
  }

  // Get daily report for a specific date
  async getDailyReport(wellId, date) {
    const wellData = await this.loadWellData(wellId);
    if (!wellData || !wellData.volveData) {
      return null;
    }

    const report = wellData.volveData.dailyReports.find(r => 
      r.date.startsWith(date.split('T')[0]));
    
    return report;
  }

  // Get telemetry data for a date range
  async getTelemetryData(wellId, startDate, endDate) {
    const wellData = await this.loadWellData(wellId);
    if (!wellData || !wellData.telemetry) {
      return [];
    }

    return wellData.telemetry.filter(t => {
      const timestamp = new Date(t.timestamp);
      const start = new Date(startDate);
      const end = new Date(endDate);
      return timestamp >= start && timestamp <= end;
    });
  }

  // Get all available dates for a well
  async getAvailableDates(wellId) {
    const wellData = await this.loadWellData(wellId);
    if (!wellData || !wellData.volveData) {
      return [];
    }

    return wellData.volveData.dailyReports.map(r => r.date);
  }

  // Get summary statistics for a well
  async getWellSummary(wellId) {
    const wellData = await this.loadWellData(wellId);
    if (!wellData) {
      return null;
    }

    const reports = wellData.volveData?.dailyReports || [];
    const telemetry = wellData.telemetry || [];

    return {
      totalReports: reports.length,
      dateRange: {
        start: reports[0]?.date,
        end: reports[reports.length - 1]?.date
      },
      totalDepth: Math.max(...telemetry.map(t => t.depth || 0)),
      averageROP: telemetry.length > 0 ? 
        telemetry.reduce((sum, t) => sum + (t.rop || 0), 0) / telemetry.length : 0,
      maxGas: Math.max(...telemetry.map(t => t.totalGas || 0)),
      totalNPT: wellData.dashboard?.kpis?.npt?.total || 0
    };
  }

  // Clear cache
  clearCache() {
    this.cache.clear();
  }
}

export default VolveDataLoader;
