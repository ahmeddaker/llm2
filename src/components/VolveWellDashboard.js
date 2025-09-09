import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Grid,
  Paper,
  Chip,
  Button,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert
} from '@mui/material';
import {
  Close as CloseIcon,
  CheckCircle as CheckCircleIcon,
  TrendingUp as TrendingUpIcon,
  History as HistoryIcon,
  Psychology as PsychologyIcon,
  Analytics as AnalyticsIcon,
  Engineering as EngineeringIcon,
  Timeline as TimelineIcon,
  Description as DescriptionIcon,
  Send as SendIcon
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
  ScatterChart,
  Scatter
} from 'recharts';

import VolveDataLoader from '../data/volveDataLoader';
import WellboreTrajectory from './WellboreTrajectory';
import ActivityTimeline from './ActivityTimeline';

const VolveWellDashboard = ({ well, onClose, onAlertAcknowledge }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState([]);
  const [dailyReport, setDailyReport] = useState(null);
  const [llmAnalysis, setLlmAnalysis] = useState(null);
  const [dateAlertCounts, setDateAlertCounts] = useState({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [dataLoader] = useState(new VolveDataLoader());
  const [chartDateRange, setChartDateRange] = useState(0); // 0 = All Time
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Normalize raw daily drilling report from Volve into UI-friendly structure
  const normalizeDailyReport = (rawReport) => {
    if (!rawReport) return null;
    const status = rawReport.statusInfo?.[0] || {};
    const fluid = rawReport.fluid?.[0] || {};
    const date = rawReport.dTimStart || status.dTim || rawReport.date;

    // Compute daily progress if start MD is available
    const md = parseFloat(status.md);
    const mdStart = parseFloat(status.mdDiaHoleStart);
    const dailyProgress = isFinite(md) && isFinite(mdStart) ? md - mdStart : undefined;

    return {
      date,
      drilling: {
        currentDepth: isFinite(md) ? md : 0,
        dailyProgress: isFinite(dailyProgress) ? dailyProgress : 0,
        rop: parseFloat(status.ropCurrent) || 0,
        wob: 0,
        torque: 0,
        rpm: 0
      },
      // Preserve original activity entries for the Activities tab
      activity: Array.isArray(rawReport.activity) ? rawReport.activity : [],
      mud: {
        density: parseFloat(fluid.density) || 0,
        viscosity: parseFloat(fluid.pv) || 0,
        ph: fluid.ph || undefined
      },
      gas: {
        totalGas: 0,
        h2s: 0,
        co2: 0
      },
      statusInfo: rawReport.statusInfo || [],
      wellboreInfo: rawReport.wellboreInfo || [],
      porePressure: rawReport.porePressure || [],
      lithShowInfo: rawReport.lithShowInfo || []
    };
  };

  useEffect(() => {
      const loadAvailableDates = async () => {
    console.log('VolveWellDashboard: Loading available dates for well:', well?.name);
    
    if (well?.volveData?.dailyReports) {
      console.log('Found', well.volveData.dailyReports.length, 'daily reports');
      
      const datesWithAlerts = well.volveData.dailyReports
        .map(report => {
          const date = report.dTimStart;
          if (!date) return null;
          
          try {
            const dateObj = new Date(date);
            const dateString = dateObj.toISOString().split('T')[0]; // Return YYYY-MM-DD format
            
            // Use the actual generated alerts from the well data for this date
            const reportDate = new Date(date);
            const reportDateString = reportDate.toISOString().split('T')[0];
            
            // Debug: Log alert information
            if (!console.logged) {
              console.log('Well alerts:', well.alerts?.length || 0);
              console.log('Sample alerts:', well.alerts?.slice(0, 3));
              console.log('Available alert types:', [...new Set(well.alerts?.map(a => a.type) || [])]);
              console.log('Available alert severities:', [...new Set(well.alerts?.map(a => a.severity) || [])]);
              console.logged = true;
            }
            
            // Get alerts that were generated for this specific date
            const dateAlerts = well.alerts?.filter(alert => {
              try {
                const alertDate = new Date(alert.timestamp);
                const alertDateString = alertDate.toISOString().split('T')[0];
                return alertDateString === reportDateString;
              } catch (error) {
                return false;
              }
            }) || [];
            
            // If no alerts found for this date, fall back to activity-based detection
            if (dateAlerts.length === 0) {
              const activities = report.activity || [];
              
              // Major alerts (red) - Equipment failures and critical issues
              const majorAlerts = activities.filter(act => 
                act.state === 'fail' || 
                (act.proprietaryCode && (
                  act.proprietaryCode.toLowerCase().includes('equipment') ||
                  act.proprietaryCode.toLowerCase().includes('circulation') ||
                  act.proprietaryCode.toLowerCase().includes('stuck') ||
                  act.proprietaryCode.toLowerCase().includes('failure') ||
                  act.proprietaryCode.toLowerCase().includes('breakdown')
                ))
              );
              
              // Warning alerts (yellow) - Operational warnings
              const warningAlerts = activities.filter(act => 
                act.proprietaryCode && (
                  act.proprietaryCode.toLowerCase().includes('kick') ||
                  act.proprietaryCode.toLowerCase().includes('instability') ||
                  act.proprietaryCode.toLowerCase().includes('deviation') ||
                  act.proprietaryCode.toLowerCase().includes('warning')
                )
              );
              
              // Notification alerts (blue) - NPT and operational notifications
              const notificationAlerts = activities.filter(act => 
                act.proprietaryCode && (
                  act.proprietaryCode.toLowerCase().includes('npt') ||
                  act.proprietaryCode.toLowerCase().includes('interruption') ||
                  act.proprietaryCode.toLowerCase().includes('delay') ||
                  act.proprietaryCode.toLowerCase().includes('wait')
                )
              );
              
              return {
                date: dateString,
                alertCounts: {
                  major: majorAlerts.length,
                  warning: warningAlerts.length,
                  notification: notificationAlerts.length,
                  total: majorAlerts.length + warningAlerts.length + notificationAlerts.length
                }
              };
            }
            
            // Categorize alerts based on their type and severity
            const majorAlerts = dateAlerts.filter(alert => 
              alert.type === 'equipment_failure' || 
              alert.severity === 'CRITICAL' ||
              alert.severity === 'HIGH'
            );
            
            const warningAlerts = dateAlerts.filter(alert => 
              alert.severity === 'WARNING' || 
              alert.severity === 'MEDIUM'
            );
            
            const notificationAlerts = dateAlerts.filter(alert => 
              alert.type === 'npt_event' || 
              alert.severity === 'INFO' || 
              alert.severity === 'LOW'
            );
            
            return {
              date: dateString,
              alertCounts: {
                major: majorAlerts.length,
                warning: warningAlerts.length,
                notification: notificationAlerts.length,
                total: majorAlerts.length + warningAlerts.length + notificationAlerts.length
              }
            };
          } catch (error) {
            console.warn('Invalid date format:', date, error);
            return null;
          }
        })
        .filter(item => item); // Filter out any failed conversions
      
      console.log('Processed', datesWithAlerts.length, 'valid dates with alerts:', datesWithAlerts);
      setAvailableDates(datesWithAlerts.map(item => item.date));
      setDateAlertCounts(datesWithAlerts.reduce((acc, item) => {
        acc[item.date] = item.alertCounts;
        return acc;
      }, {}));
      
      if (datesWithAlerts.length > 0) {
        setSelectedDate(datesWithAlerts[datesWithAlerts.length - 1].date); // Latest date
      }
    } else {
      console.warn('No daily reports found in well volveData');
    }
  };

    const loadLatestReport = async () => {
      if (well?.volveData?.dailyReports) {
        const latest = well.volveData.dailyReports[well.volveData.dailyReports.length - 1];
        setDailyReport(normalizeDailyReport(latest));
        if (latest?.dTimStart) {
          try {
            const dateObj = new Date(latest.dTimStart);
            setSelectedDate(dateObj.toISOString().split('T')[0]); // Convert to YYYY-MM-DD format
          } catch (error) {
            console.warn('Invalid date format in latest report:', latest.dTimStart);
          }
        }
      }
    };

    if (well) {
      loadAvailableDates();
      loadLatestReport();
    }
  }, [well, dataLoader]);



  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleDateChange = async (event) => {
    const date = event.target.value;
    setSelectedDate(date);
    
    if (well?.volveData?.dailyReports && date) {
      const report = well.volveData.dailyReports.find(r => {
        if (!r.dTimStart) return false;
        try {
          const reportDate = new Date(r.dTimStart);
          const selectedDate = new Date(date);
          return reportDate.toDateString() === selectedDate.toDateString();
        } catch (error) {
          console.warn('Error comparing dates:', error);
          return false;
        }
      });
      setDailyReport(normalizeDailyReport(report));
    }
  };

  const handleLLMAnalysis = async () => {
    if (!well || !selectedDate || !dailyReport) return;
    
    setIsAnalyzing(true);
    try {
      // Prepare comprehensive daily drilling report for LLM analysis
      const completeDailyReport = {
        wellInformation: {
          wellName: well.name,
          operator: dailyReport.wellboreInfo?.[0]?.operator || 'Unknown',
          rigName: dailyReport.wellboreInfo?.[0]?.rigAlias?.[0]?.name || 'Unknown',
          spudDate: dailyReport.wellboreInfo?.[0]?.dTimSpud,
          reportDate: dailyReport.dTimStart,
          reportNumber: dailyReport.statusInfo?.[0]?.reportNo
        },
        statusInformation: dailyReport.statusInfo?.[0] || {},
        fluidProperties: dailyReport.fluid || [],
        porePressure: dailyReport.porePressure || [],
        lithology: dailyReport.lithShowInfo || [],
        activities: dailyReport.activity || [],
        surveyStations: dailyReport.surveyStation || [],
        wellboreInfo: dailyReport.wellboreInfo || [],
        summary: {
          summary24Hr: dailyReport.statusInfo?.[0]?.sum24Hr,
          forecast24Hr: dailyReport.statusInfo?.[0]?.forecast24Hr,
          currentDepth: dailyReport.statusInfo?.[0]?.md,
          tvd: dailyReport.statusInfo?.[0]?.tvd,
          rop: dailyReport.statusInfo?.[0]?.ropCurrent
        },
        metadata: {
          docName: dailyReport.docName,
          versionKind: dailyReport.versionKind,
          createDate: dailyReport.createDate
        }
      };

      console.log('Sending complete daily report to LLM:', completeDailyReport);

      // Send to LLM endpoint
      const analysis = await dataLoader.processor.sendCompleteDailyReportToLLM(completeDailyReport);
      console.log('LLM Analysis received:', analysis);
      setLlmAnalysis(analysis);
      
      // Update well alerts with LLM results
      if (analysis?.alerts) {
        console.log('LLM Analysis completed with alerts:', analysis.alerts);
      }
    } catch (error) {
      console.error('LLM Analysis failed:', error);
      // Show user-friendly error message
      setLlmAnalysis({
        error: true,
        message: 'Failed to analyze daily report. Please try again.',
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsAnalyzing(false);
    }
  };



  // Enhanced chart data for Volve wells with proper date filtering
  const getTimelineData = () => {
    if (!well?.telemetry) return [];
    
    const now = new Date();
    let startDate, endDate;
    
    if (customStartDate && customEndDate) {
      // Use custom date range
      startDate = new Date(customStartDate);
      endDate = new Date(customEndDate);
    } else if (chartDateRange === 0) {
      // Show all time - no date filtering
      return well.telemetry
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(t => ({
          date: new Date(t.timestamp).toLocaleDateString(),
          rop: t.rop,
          wob: t.wob,
          torque: t.torque,
          rpm: t.rpm,
          flowRate: t.flowRate,
          standpipe: t.standpipe,
          depth: t.depth,
          mudDensity: t.mudDensity,
          totalGas: t.totalGas
        }));
    } else {
      // Use last N days
      endDate = new Date(now);
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - chartDateRange);
    }
    
    return well.telemetry
      .filter(t => {
        const telemetryDate = new Date(t.timestamp);
        return telemetryDate >= startDate && telemetryDate <= endDate;
      })
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .map(t => ({
        date: new Date(t.timestamp).toLocaleDateString(),
        rop: t.rop,
        wob: t.wob,
        torque: t.torque,
        rpm: t.rpm,
        flowRate: t.flowRate,
        standpipe: t.standpipe,
        depth: t.depth,
        mudDensity: t.mudDensity,
        totalGas: t.totalGas
      }));
  };

  const getMudData = () => {
    if (!well?.telemetry) return [];
    
    const now = new Date();
    let startDate, endDate;
    
    if (customStartDate && customEndDate) {
      // Use custom date range
      startDate = new Date(customStartDate);
      endDate = new Date(customEndDate);
    } else if (chartDateRange === 0) {
      // Show all time - no date filtering
      return well.telemetry
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(t => ({
          date: new Date(t.timestamp).toLocaleDateString(),
          density: t.mudDensity,
          viscosity: t.mudViscosity || 0,
          depth: t.depth
        }));
    } else {
      // Use last N days
      endDate = new Date(now);
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - chartDateRange);
    }
    
    return well.telemetry
      .filter(t => {
        const telemetryDate = new Date(t.timestamp);
        return telemetryDate >= startDate && telemetryDate <= endDate;
      })
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .map(t => ({
        date: new Date(t.timestamp).toLocaleDateString(),
        density: t.mudDensity,
        viscosity: t.mudViscosity || 0,
        depth: t.depth
      }));
  };

  const getGasData = () => {
    if (!well?.telemetry) return [];
    
    const now = new Date();
    let startDate, endDate;
    
    if (customStartDate && customEndDate) {
      // Use custom date range
      startDate = new Date(customStartDate);
      endDate = new Date(customEndDate);
    } else if (chartDateRange === 0) {
      // Show all time - no date filtering
      return well.telemetry
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(t => ({
          date: new Date(t.timestamp).toLocaleDateString(),
          totalGas: t.totalGas,
          h2s: t.h2s,
          co2: t.co2,
          depth: t.depth
        }));
    } else {
      // Use last N days
      endDate = new Date(now);
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - chartDateRange);
    }
    
    return well.telemetry
      .filter(t => {
        const telemetryDate = new Date(t.timestamp);
        return telemetryDate >= startDate && telemetryDate <= endDate;
      })
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .map(t => ({
        date: new Date(t.timestamp).toLocaleDateString(),
        totalGas: t.totalGas,
        h2s: t.h2s,
        co2: t.co2,
        depth: t.depth
      }));
  };

  const getActivityData = () => {
    if (!dailyReport?.activity) return [];
    
    return dailyReport.activity.map(activity => ({
      name: activity.comments || activity.proprietaryCode,
      duration: activity.duration || 0,
      phase: activity.phase || 'unknown',
      startTime: activity.dTimStart,
      endTime: activity.dTimEnd,
      md: activity.md,
      state: activity.state,
      proprietaryCode: activity.proprietaryCode
    }));
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Box
          sx={{
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            padding: '12px',
            boxShadow: '0 4px 12px var(--shadow)'
          }}
        >
          <Typography variant="body2" sx={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            {label}
          </Typography>
          {payload.map((entry, index) => (
            <Typography
              key={index}
              variant="body2"
              sx={{ color: entry.color, mt: 0.5 }}
            >
              {entry.name}: {entry.value}
            </Typography>
          ))}
        </Box>
      );
    }
    return null;
  };

  if (!well) return null;

  return (
    <Dialog
      open={true}
      onClose={onClose}
      maxWidth="xl"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
          maxHeight: '90vh',
          minHeight: '80vh'
        }
      }}
    >
      {/* Header */}
      <DialogTitle sx={{ 
        borderBottom: '1px solid var(--border)',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
            {well.name} - Volve Well Dashboard
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              Depth: {well.metadata.currentDepth.toLocaleString()} ft MD
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              Operator: {well.metadata.operator}
            </Typography>
            <Chip
              label={well.metadata.status.replace('_', ' ')}
              size="small"
              color={well.metadata.status === 'ACTIVE_DRILLING' ? 'success' : 'default'}
            />
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              Reports: {well.metadata.totalReports}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: 'var(--text-secondary)' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        {/* Date Selector */}
        <Box sx={{ p: 2, borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-tertiary)' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Select Date</InputLabel>
                <Select
                  value={selectedDate || ''}
                  onChange={handleDateChange}
                  sx={{
                    backgroundColor: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--border)'
                    }
                  }}
                >
                  {availableDates.length === 0 ? (
                    <MenuItem disabled>No dates available</MenuItem>
                  ) : (
                    availableDates.map((date) => {
                      const alertCounts = dateAlertCounts[date] || { major: 0, warning: 0, notification: 0, total: 0 };
                      return (
                        <MenuItem key={date} value={date}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <Typography variant="body2">
                              {new Date(date).toLocaleDateString()}
                            </Typography>
                            {alertCounts.total > 0 && (
                              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                                {alertCounts.major > 0 && (
                                  <Chip
                                    label={alertCounts.major}
                                    size="small"
                                    sx={{
                                      backgroundColor: 'var(--alert-critical)',
                                      color: 'white',
                                      fontSize: '0.7rem',
                                      height: 20,
                                      minWidth: 20
                                    }}
                                  />
                                )}
                                {alertCounts.warning > 0 && (
                                  <Chip
                                    label={alertCounts.warning}
                                    size="small"
                                    sx={{
                                      backgroundColor: 'var(--alert-warning)',
                                      color: 'white',
                                      fontSize: '0.7rem',
                                      height: 20,
                                      minWidth: 20
                                    }}
                                  />
                                )}
                                {alertCounts.notification > 0 && (
                                  <Chip
                                    label={alertCounts.notification}
                                    size="small"
                                    sx={{
                                      backgroundColor: 'var(--alert-info)',
                                      color: 'white',
                                      fontSize: '0.7rem',
                                      height: 20,
                                      minWidth: 20
                                    }}
                                  />
                                )}
                              </Box>
                            )}
                          </Box>
                        </MenuItem>
                      );
                    })
                  )}
                </Select>
                

              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<SendIcon />}
                  onClick={handleLLMAnalysis}
                  disabled={isAnalyzing || !selectedDate}
                  sx={{
                    backgroundColor: 'var(--alert-info)',
                    '&:hover': { backgroundColor: 'var(--alert-info)' }
                  }}
                >
                  {isAnalyzing ? 'Analyzing...' : 'Send to LLM for Analysis'}
                </Button>
                

              </Box>
            </Grid>
          </Grid>
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'var(--border)' }}>
          <Tabs value={activeTab} onChange={handleTabChange} sx={{ px: 3 }}>
            <Tab label="Overview" icon={<AnalyticsIcon />} />
            <Tab label="Daily Report" icon={<TimelineIcon />} />
            <Tab label="Drilling Trends" icon={<TrendingUpIcon />} />
            <Tab label="Mud & Gas" icon={<EngineeringIcon />} />
            <Tab label="Wellbore Trajectory" icon={<HistoryIcon />} />
            <Tab label="Activities" icon={<HistoryIcon />} />
            <Tab label="Daily Details" icon={<DescriptionIcon />} />
            <Tab label="AI Analysis" icon={<PsychologyIcon />} />
          </Tabs>
        </Box>

        <Box sx={{ p: 3 }}>
          {/* Overview Tab */}
          {activeTab === 0 && (
            <Grid container spacing={3}>
              {/* Well Summary */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Well Summary
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-info)', fontWeight: 600 }}>
                          {well.metadata.totalReports}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Total Reports
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-warning)', fontWeight: 600 }}>
                          {well.dashboard?.kpis?.rop?.average?.toFixed(1) || 0}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Avg ROP (ft/hr)
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-critical)', fontWeight: 600 }}>
                          {well.dashboard?.kpis?.npt?.total?.toFixed(1) || 0}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Total NPT (hrs)
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-success)', fontWeight: 600 }}>
                          {well.metadata.currentDepth.toLocaleString()}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Current Depth (ft)
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Data Management */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Data Management
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Button
                      variant="outlined"
                      color="primary"
                      onClick={() => {/* TODO: Add daily drilling report */}}
                      sx={{ justifyContent: 'flex-start' }}
                    >
                      📝 Add Daily Drilling Report
                    </Button>
                    <Button
                      variant="outlined"
                      color="secondary"
                      onClick={() => {/* TODO: Refresh from parquet */}}
                      sx={{ justifyContent: 'flex-start' }}
                    >
                      🔄 Refresh DDRs
                    </Button>
                    <Typography variant="caption" color="text.secondary">
                      Last updated: {well.metadata?.dateRange?.end ? new Date(well.metadata.dateRange.end).toLocaleString() : 'Unknown'}
                    </Typography>
                  </Box>
                </Paper>
              </Grid>

              {/* Current Status */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Current Status
                  </Typography>
                  {dailyReport && (
                    <Box>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Date:</strong> {new Date(dailyReport.date).toLocaleDateString()}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>ROP:</strong> {dailyReport.drilling?.rop || 0} ft/hr
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>WOB:</strong> {dailyReport.drilling?.wob || 0} klbs
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Torque:</strong> {dailyReport.drilling?.torque || 0} ft-lbs
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Mud Density:</strong> {dailyReport.mud?.density || 0} sg
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Total Gas:</strong> {dailyReport.gas?.totalGas || 0} units
                      </Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>

              {/* ROP Trend Chart with Date Controls */}
              <Grid item xs={12}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      ROP Trend - {customStartDate && customEndDate ? 'Custom Range' : chartDateRange === 0 ? 'All Time' : `Last ${chartDateRange} Days`}
                    </Typography>
                    
                    {/* Date Range Controls */}
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <FormControl size="small" sx={{ minWidth: 120 }}>
                        <InputLabel>Time Range</InputLabel>
                        <Select
                          value={chartDateRange}
                          label="Time Range"
                          onChange={(e) => {
                            setChartDateRange(e.target.value);
                            setCustomStartDate('');
                            setCustomEndDate('');
                          }}
                        >
                          <MenuItem value={0}>All Time</MenuItem>
                          <MenuItem value={7}>Last 7 Days</MenuItem>
                          <MenuItem value={30}>Last 30 Days</MenuItem>
                          <MenuItem value={90}>Last 90 Days</MenuItem>
                          <MenuItem value={365}>Last Year</MenuItem>
                          <MenuItem value={-1}>Custom Range</MenuItem>
                        </Select>
                      </FormControl>
                      
                      {chartDateRange === -1 && (
                        <>
                          <input
                            type="date"
                            value={customStartDate}
                            onChange={(e) => setCustomStartDate(e.target.value)}
                            style={{
                              padding: '8px',
                              borderRadius: '4px',
                              border: '1px solid #ccc',
                              fontSize: '14px'
                            }}
                          />
                          <input
                            type="date"
                            value={customEndDate}
                            onChange={(e) => setCustomEndDate(e.target.value)}
                            style={{
                              padding: '8px',
                              borderRadius: '4px',
                              border: '1px solid #ccc',
                              fontSize: '14px'
                            }}
                          />
                        </>
                      )}
                    </Box>
                  </Box>
                  
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={getTimelineData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" stroke="var(--text-secondary)" />
                      <YAxis stroke="var(--text-secondary)" />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="rop"
                        stroke="var(--alert-info)"
                        strokeWidth={2}
                        name="ROP (ft/hr)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Daily Report Tab */}
          {activeTab === 1 && dailyReport && (
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Daily Report - {new Date(dailyReport.date).toLocaleDateString()}
                  </Typography>
                  
                  <Grid container spacing={3}>
                    {/* Drilling Data */}
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                        Drilling Parameters
                      </Typography>
                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            Current Depth
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.drilling?.currentDepth?.toLocaleString()} ft
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            Daily Progress
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.drilling?.dailyProgress} ft
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            ROP
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.drilling?.rop} ft/hr
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            WOB
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.drilling?.wob} klbs
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            Torque
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.drilling?.torque} ft-lbs
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            RPM
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.drilling?.rpm}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>

                    {/* Mud & Gas Data */}
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                        Mud & Gas Data
                      </Typography>
                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            Mud Density
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.mud?.density} sg
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            Viscosity
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.mud?.viscosity} cP
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            pH
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.mud?.ph}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            Total Gas
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.gas?.totalGas} units
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            H2S
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.gas?.h2s} ppm
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            CO2
                          </Typography>
                          <Typography variant="h6">
                            {dailyReport.gas?.co2} ppm
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Drilling Trends Tab */}
          {activeTab === 2 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Drilling Parameters Trend
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={getTimelineData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" stroke="var(--text-secondary)" />
                      <YAxis stroke="var(--text-secondary)" />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="rop"
                        stroke="var(--alert-info)"
                        strokeWidth={2}
                        name="ROP (ft/hr)"
                      />
                      <Line
                        type="monotone"
                        dataKey="wob"
                        stroke="var(--alert-warning)"
                        strokeWidth={2}
                        name="WOB (klbs)"
                      />
                      <Line
                        type="monotone"
                        dataKey="torque"
                        stroke="var(--alert-critical)"
                        strokeWidth={2}
                        name="Torque (ft-lbs)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                    Depth vs Parameters
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Shows how drilling parameters (ROP, WOB) vary with depth. This scatter plot helps identify optimal parameter ranges at different depths and detect depth-dependent drilling challenges or formation changes.
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <ScatterChart data={getTimelineData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="depth" stroke="var(--text-secondary)" />
                      <YAxis stroke="var(--text-secondary)" />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Scatter dataKey="rop" fill="var(--alert-info)" name="ROP" />
                      <Scatter dataKey="wob" fill="var(--alert-warning)" name="WOB" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Mud & Gas Tab */}
          {activeTab === 3 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Mud Properties Trend
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={getMudData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" stroke="var(--text-secondary)" />
                      <YAxis 
                        yAxisId="density"
                        orientation="left"
                        stroke="var(--alert-info)" 
                        label={{ value: 'Density (sg)', angle: -90, position: 'insideLeft' }}
                        domain={['dataMin - 0.1', 'dataMax + 0.1']}
                      />
                      <YAxis 
                        yAxisId="viscosity"
                        orientation="right"
                        stroke="var(--alert-warning)"
                        label={{ value: 'Viscosity (cP)', angle: 90, position: 'insideRight' }}
                        domain={['dataMin - 5', 'dataMax + 5']}
                      />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line
                        yAxisId="density"
                        type="monotone"
                        dataKey="density"
                        stroke="var(--alert-info)"
                        strokeWidth={3}
                        dot={false}
                        activeDot={{ r: 5, fill: 'var(--alert-info)' }}
                        name="Density (sg)"
                      />
                      <Line
                        yAxisId="viscosity"
                        type="monotone"
                        dataKey="viscosity"
                        stroke="var(--alert-warning)"
                        strokeWidth={3}
                        dot={false}
                        activeDot={{ r: 5, fill: 'var(--alert-warning)' }}
                        name="Viscosity (cP)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Gas Readings Trend
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={getGasData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" stroke="var(--text-secondary)" />
                      <YAxis stroke="var(--text-secondary)" />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="totalGas"
                        stroke="var(--alert-critical)"
                        strokeWidth={2}
                        name="Total Gas"
                      />
                      <Line
                        type="monotone"
                        dataKey="h2s"
                        stroke="var(--alert-warning)"
                        strokeWidth={2}
                        name="H2S"
                      />
                      <Line
                        type="monotone"
                        dataKey="co2"
                        stroke="var(--alert-info)"
                        strokeWidth={2}
                        name="CO2"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Wellbore Trajectory Tab */}
          {activeTab === 4 && (
            <Box sx={{ p: 3 }}>
              {well.volveData?.surveyStations && well.volveData.surveyStations.length > 0 ? (
                <WellboreTrajectory 
                  surveyStations={well.volveData.surveyStations}
                  currentDepth={parseFloat(well.metadata?.currentDepth) || 0}
                />
              ) : (
                <Paper sx={{ p: 3, textAlign: 'center', backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ color: 'var(--text-secondary)' }}>
                    No survey station data available for this well
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 1 }}>
                    Survey station data is required to display wellbore trajectory
                  </Typography>
                </Paper>
              )}
            </Box>
          )}

          {/* Activities Tab */}
          {activeTab === 5 && (
            <Box sx={{ p: 3 }}>
              {dailyReport?.activity ? (
                <ActivityTimeline 
                  activities={dailyReport.activity}
                  selectedDate={selectedDate}
                />
              ) : (
                <Paper sx={{ p: 3, textAlign: 'center', backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ color: 'var(--text-secondary)' }}>
                    {selectedDate ? 'No activity data available for selected date' : 'Please select a date to view activities'}
                  </Typography>
                </Paper>
              )}
            </Box>
          )}

          {/* Legacy Activities Tab (keeping for compatibility) */}
          {activeTab === 5 && dailyReport && false && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Daily Activities - {new Date(dailyReport.date).toLocaleDateString()}
                  </Typography>
                  <List>
                    {dailyReport.activities?.map((activity, index) => (
                      <ListItem key={index} sx={{ px: 0 }}>
                        <ListItemIcon>
                          <CheckCircleIcon sx={{ color: 'var(--alert-info)' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={activity.activity}
                          secondary={`${activity.phase} - ${activity.duration.toFixed(1)} hours`}
                          primaryTypographyProps={{
                            sx: { color: 'var(--text-primary)' }
                          }}
                          secondaryTypographyProps={{
                            sx: { color: 'var(--text-secondary)' }
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Activity Breakdown
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={getActivityData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="duration"
                      >
                        {getActivityData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={`hsl(${index * 60}, 70%, 50%)`} />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Daily Details Tab */}
          {activeTab === 6 && dailyReport && (
            <Grid container spacing={3}>
              {/* Status Information */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Status Information
                  </Typography>
                  {dailyReport.statusInfo?.[0] && (
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Measured Depth (MD)
                        </Typography>
                        <Typography variant="h6" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.statusInfo[0].md || 'N/A'} m
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          True Vertical Depth (TVD)
                        </Typography>
                        <Typography variant="h6" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.statusInfo[0].tvd || 'N/A'} m
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Hole Diameter
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.statusInfo[0].diaHole || 'N/A'}"
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          ROP Current
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.statusInfo[0].ropCurrent || 'N/A'} m/h
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 1 }}>
                          24hr Summary
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-primary)', mt: 1, whiteSpace: 'pre-wrap' }}>
                          {dailyReport.statusInfo[0].sum24Hr || 'No summary available'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 1 }}>
                          24hr Forecast
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-primary)', mt: 1 }}>
                          {dailyReport.statusInfo[0].forecast24Hr || 'No forecast available'}
                        </Typography>
                      </Grid>
                    </Grid>
                  )}
                </Paper>
              </Grid>

              {/* Fluid Information */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Fluid Properties
                  </Typography>
                  {dailyReport.fluid?.[0] && (
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Density
                        </Typography>
                        <Typography variant="h6" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.fluid[0].density || 'N/A'} sg
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Plastic Viscosity (PV)
                        </Typography>
                        <Typography variant="h6" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.fluid[0].pv || 'N/A'} cP
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Yield Point (YP)
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.fluid[0].yp || 'N/A'} lb/100ft²
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Mud Type
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.fluid[0].type || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 1 }}>
                          Sample Location
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.fluid[0].locationSample || 'N/A'}
                        </Typography>
                      </Grid>
                    </Grid>
                  )}
                </Paper>
              </Grid>

              {/* Pore Pressure */}
              {dailyReport.porePressure?.[0] && (
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                    <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                      Pore Pressure
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Equivalent Mud Weight
                        </Typography>
                        <Typography variant="h6" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.porePressure[0].equivalentMudWeight || 'N/A'} sg
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Reading Kind
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.porePressure[0].readingKind || 'N/A'}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>
              )}

              {/* Lithology Information */}
              {dailyReport.lithShowInfo?.[0] && (
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                    <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                      Lithology
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Formation
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                          {dailyReport.lithShowInfo[0].lithology || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          MD Top
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.lithShowInfo[0].mdTop || 'N/A'} m
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          MD Bottom
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.lithShowInfo[0].mdBottom || 'N/A'} m
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>
              )}

              {/* Wellbore Information */}
              <Grid item xs={12}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Wellbore Information
                  </Typography>
                  {dailyReport.wellboreInfo?.[0] && (
                    <Grid container spacing={3}>
                      <Grid item xs={12} md={3}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Operator
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                          {dailyReport.wellboreInfo[0].operator || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Rig Name
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.wellboreInfo[0].rigAlias?.[0]?.name || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Spud Date
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.wellboreInfo[0].dTimSpud ? new Date(dailyReport.wellboreInfo[0].dTimSpud).toLocaleDateString() : 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Days Behind
                        </Typography>
                        <Typography variant="body1" sx={{ color: 'var(--text-primary)' }}>
                          {dailyReport.wellboreInfo[0].daysBehind || 'N/A'}
                        </Typography>
                      </Grid>
                    </Grid>
                  )}
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* AI Analysis Tab */}
          {activeTab === 7 && (
            <Grid container spacing={3}>
              {llmAnalysis ? (
                <>
                  {/* Risk Score and Summary */}
                  <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                        AI Analysis Results
                      </Typography>
                      <Box sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2">Risk Score</Typography>
                          <Typography variant="body2" sx={{ color: 'var(--alert-critical)' }}>
                            {llmAnalysis.riskScore}/100
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={llmAnalysis.riskScore}
                          sx={{
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: 'var(--bg-primary)',
                            '& .MuiLinearProgress-bar': {
                              backgroundColor: llmAnalysis.riskScore > 70 ? 'var(--alert-critical)' :
                                               llmAnalysis.riskScore > 40 ? 'var(--alert-warning)' : 'var(--alert-info)'
                            }
                          }}
                        />
                      </Box>
                      <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 2 }}>
                        {llmAnalysis.summary}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {llmAnalysis.recommendations?.slice(0, 3).map((rec, index) => (
                          <Chip
                            key={index}
                            label={rec}
                            size="small"
                            variant="outlined"
                            sx={{ borderColor: 'var(--border)' }}
                          />
                        ))}
                      </Box>
                    </Paper>
                  </Grid>

                  {/* AI Predictions */}
                  <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                        AI Predictions
                      </Typography>
                      {llmAnalysis.predictions?.map((prediction, index) => (
                        <Box key={index} sx={{ mb: 2, p: 2, backgroundColor: 'var(--bg-secondary)', borderRadius: '8px' }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="body1" sx={{ fontWeight: 600 }}>
                              {prediction.parameter || prediction.timeframe} Forecast
                            </Typography>
                            <Chip
                              label={`${(prediction.confidence * 100).toFixed(0)}%`}
                              size="small"
                              color={prediction.confidence > 0.7 ? 'error' : prediction.confidence > 0.4 ? 'warning' : 'info'}
                            />
                          </Box>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
                            Trend: {prediction.trend}
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
                            Forecast: {prediction.forecast}
                          </Typography>
                        </Box>
                      ))}
                    </Paper>
                  </Grid>

                  {/* Detailed Analysis Sections */}
                  {llmAnalysis.analysis && (
                    <>
                      {/* Risk Assessment */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Risk Assessment
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {llmAnalysis.analysis.riskAssessment}
                          </Typography>
                        </Paper>
                      </Grid>

                      {/* Operational Efficiency */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Operational Efficiency
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {llmAnalysis.analysis.operationalEfficiency}
                          </Typography>
                        </Paper>
                      </Grid>

                      {/* NPT Analysis */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            NPT Analysis
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {llmAnalysis.analysis.nptAnalysis}
                          </Typography>
                        </Paper>
                      </Grid>

                      {/* Formation Insights */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Formation Insights
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {llmAnalysis.analysis.formationInsights}
                          </Typography>
                        </Paper>
                      </Grid>

                      {/* Mud Program Evaluation */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Mud Program Evaluation
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {llmAnalysis.analysis.mudProgramEvaluation}
                          </Typography>
                        </Paper>
                      </Grid>

                      {/* Wellbore Stability */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Wellbore Stability
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {llmAnalysis.analysis.wellboreStability}
                          </Typography>
                        </Paper>
                      </Grid>

                      {/* Equipment Recommendations */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Equipment Recommendations
                          </Typography>
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {llmAnalysis.analysis.equipmentRecommendations?.map((rec, index) => (
                              <Box key={index} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <Typography variant="body2" sx={{ color: 'var(--alert-info)', mt: 0.5 }}>•</Typography>
                                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                                  {rec}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                        </Paper>
                      </Grid>

                      {/* Next 24 Hours Recommendations */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                            Next 24 Hours Recommendations
                          </Typography>
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {llmAnalysis.analysis.next24HrRecommendations?.map((rec, index) => (
                              <Box key={index} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <Typography variant="body2" sx={{ color: 'var(--alert-warning)', mt: 0.5 }}>•</Typography>
                                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                                  {rec}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                        </Paper>
                      </Grid>
                    </>
                  )}
                </>
              ) : (
                <Grid item xs={12}>
                  <Alert severity="info">
                    Click "Send to LLM for Analysis" to get AI-powered insights for the selected date.
                  </Alert>
                </Grid>
              )}
            </Grid>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default VolveWellDashboard;
