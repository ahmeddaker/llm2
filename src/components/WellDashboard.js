import React, { useState } from 'react';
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
  Divider,
  LinearProgress
} from '@mui/material';
import {
  Close as CloseIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  TrendingUp as TrendingUpIcon,
  Download as DownloadIcon,
  Notifications as NotificationsIcon,
  Visibility as VisibilityIcon,
  History as HistoryIcon,
  GetApp as GetAppIcon,
  Psychology as PsychologyIcon,
  Analytics as AnalyticsIcon,
  Engineering as EngineeringIcon
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { AlertSeverity } from '../types';

const WellDashboard = ({ well, onClose, onAlertAcknowledge }) => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const getAlertIcon = (severity) => {
    switch (severity) {
      case AlertSeverity.CRITICAL:
        return <ErrorIcon sx={{ color: 'var(--alert-critical)' }} />;
      case AlertSeverity.WARNING:
        return <WarningIcon sx={{ color: 'var(--alert-warning)' }} />;
      case AlertSeverity.INFO:
        return <InfoIcon sx={{ color: 'var(--alert-info)' }} />;
      default:
        return <CheckCircleIcon sx={{ color: 'var(--alert-success)' }} />;
    }
  };

  const getAlertColor = (severity) => {
    switch (severity) {
      case AlertSeverity.CRITICAL:
        return 'var(--alert-critical)';
      case AlertSeverity.WARNING:
        return 'var(--alert-warning)';
      case AlertSeverity.INFO:
        return 'var(--alert-info)';
      default:
        return 'var(--alert-success)';
    }
  };

  // Dynamic chart data based on well data
  const timelineData = [
    { time: '00:00', rop: well.telemetry.rop, torque: well.telemetry.torque, pressure: well.telemetry.pressure, gas: well.telemetry.gasReading },
    { time: '04:00', rop: well.telemetry.rop + 2, torque: well.telemetry.torque + 100, pressure: well.telemetry.pressure + 50, gas: well.telemetry.gasReading + 5 },
    { time: '08:00', rop: well.telemetry.rop - 3, torque: well.telemetry.torque + 200, pressure: well.telemetry.pressure + 100, gas: well.telemetry.gasReading + 10 },
    { time: '12:00', rop: 0, torque: well.telemetry.torque, pressure: well.telemetry.pressure, gas: well.telemetry.gasReading + 100 },
    { time: '16:00', rop: 0, torque: well.telemetry.torque, pressure: well.telemetry.pressure, gas: well.telemetry.gasReading + 100 },
    { time: '20:00', rop: well.telemetry.rop - 5, torque: well.telemetry.torque - 100, pressure: well.telemetry.pressure - 50, gas: well.telemetry.gasReading + 50 },
    { time: '24:00', rop: well.telemetry.rop, torque: well.telemetry.torque, pressure: well.telemetry.pressure, gas: well.telemetry.gasReading }
  ];

  // Create depth data from well alerts and current depth
  const depthData = [
    { depth: well.metadata.currentDepth * 0.8, event: 'Normal Drilling', severity: 'normal' },
    ...well.alerts.map(alert => ({
      depth: alert.depth,
      event: alert.type.replace('_', ' '),
      severity: alert.severity.toLowerCase()
    })),
    { depth: well.metadata.currentDepth, event: 'Current Depth', severity: 'current' }
  ];

  // Dynamic NPT data based on well alerts
  const nptData = [
    { name: 'Equipment', value: well.alerts.filter(a => a.type.includes('EQUIPMENT')).length * 15, color: '#ff4444' },
    { name: 'Formation', value: well.alerts.filter(a => a.type.includes('LOST_CIRCULATION') || a.type.includes('WELLBORE')).length * 20, color: '#00aaff' },
    { name: 'Stuck Pipe', value: well.alerts.filter(a => a.type.includes('STUCK_PIPE')).length * 25, color: '#ffaa00' },
    { name: 'Gas Entry', value: well.alerts.filter(a => a.type.includes('GAS_ENTRY')).length * 15, color: '#00ff88' },
    { name: 'Other', value: Math.max(5, well.alerts.length * 5), color: '#7a8ba8' }
  ].filter(item => item.value > 0);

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
            {well.id} - Well Dashboard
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
              Last Update: {well.telemetry.lastUpdate.toLocaleTimeString()}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: 'var(--text-secondary)' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'var(--border)' }}>
          <Tabs value={activeTab} onChange={handleTabChange} sx={{ px: 3 }}>
            <Tab label="Overview" icon={<AnalyticsIcon />} />
            <Tab label="Alerts" icon={<WarningIcon />} />
            <Tab label="AI Analysis" icon={<PsychologyIcon />} />
            <Tab label="Charts" icon={<TrendingUpIcon />} />
            <Tab label="Well Schematic" icon={<EngineeringIcon />} />
          </Tabs>
        </Box>

        <Box sx={{ p: 3 }}>
          {/* Overview Tab */}
          {activeTab === 0 && (
            <Grid container spacing={3}>
              {/* Real-Time KPIs */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Real-Time KPIs
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-info)', fontWeight: 600 }}>
                          {well.telemetry.rop}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          ROP (ft/hr)
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                          Avg: {well.dashboard?.kpis?.rop?.average || 45}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-warning)', fontWeight: 600 }}>
                          {well.telemetry.wob.toLocaleString()}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          WOB (lbs)
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                          Optimal: {well.dashboard?.kpis?.wob?.optimal?.toLocaleString() || '40,000'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-critical)', fontWeight: 600 }}>
                          {well.dashboard?.kpis?.mudLosses?.rate || 0}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          Mud Losses (bbl/hr)
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                          Total: {well.dashboard?.kpis?.mudLosses?.cumulative || 0}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ color: 'var(--alert-info)', fontWeight: 600 }}>
                          {well.dashboard?.kpis?.npt?.total || 0}%
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                          NPT (%)
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                          Current: {well.dashboard?.kpis?.npt?.current || 0}m
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Risk Assessment */}
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    AI Risk Assessment
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Risk Score</Typography>
                      <Typography variant="body2" sx={{ color: 'var(--alert-critical)' }}>
                        {well.llmAnalysis.riskScore}/100
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={well.llmAnalysis.riskScore}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: 'var(--bg-primary)',
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: well.llmAnalysis.riskScore > 70 ? 'var(--alert-critical)' :
                                           well.llmAnalysis.riskScore > 40 ? 'var(--alert-warning)' : 'var(--alert-info)'
                        }
                      }}
                    />
                  </Box>
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 2 }}>
                    {well.llmAnalysis.summary}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {well.llmAnalysis.recommendations.slice(0, 3).map((rec, index) => (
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

              {/* Operational Timeline */}
              <Grid item xs={12}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Last 24 Hours - Operational Timeline
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={timelineData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="time" stroke="var(--text-secondary)" />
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
                        dataKey="torque"
                        stroke="var(--alert-warning)"
                        strokeWidth={2}
                        name="Torque (ft-lbs)"
                      />
                      <Line
                        type="monotone"
                        dataKey="pressure"
                        stroke="var(--alert-critical)"
                        strokeWidth={2}
                        name="Pressure (psi)"
                      />
                      <Line
                        type="monotone"
                        dataKey="gas"
                        stroke="var(--alert-success)"
                        strokeWidth={2}
                        name="Gas (units)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Alerts Tab */}
          {activeTab === 1 && (
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Active Alerts ({well.alerts.length})
                  </Typography>
                  <List>
                    {well.alerts.map((alert, index) => (
                      <React.Fragment key={alert.id}>
                        <ListItem
                          sx={{
                            backgroundColor: 'var(--bg-secondary)',
                            borderRadius: '8px',
                            mb: 1,
                            border: `1px solid ${getAlertColor(alert.severity)}`
                          }}
                        >
                          <ListItemIcon>
                            {getAlertIcon(alert.severity)}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                  {alert.type.replace('_', ' ')}
                                </Typography>
                                <Chip
                                  label={alert.severity}
                                  size="small"
                                  sx={{
                                    backgroundColor: getAlertColor(alert.severity),
                                    color: 'white',
                                    fontSize: '0.7rem'
                                  }}
                                />
                                <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                                  {alert.timeAgo}
                                </Typography>
                              </Box>
                            }
                            secondary={
                              <Box>
                                <Typography variant="body2" sx={{ mb: 1 }}>
                                  {alert.description}
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
                                  Depth: {alert.depth.toLocaleString()} ft MD
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
                                  AI Summary: {alert.aiSummary}
                                </Typography>
                                {alert.mitigationActions && alert.mitigationActions.length > 0 && (
                                  <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                                      Mitigation Actions:
                                    </Typography>
                                    {alert.mitigationActions.map((action, actionIndex) => (
                                      <Typography
                                        key={actionIndex}
                                        variant="caption"
                                        sx={{ display: 'block', color: 'var(--text-muted)', mt: 0.5 }}
                                      >
                                        • {action.description} ({action.status})
                                      </Typography>
                                    ))}
                                  </Box>
                                )}
                              </Box>
                            }
                          />
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {alert.status === 'OPEN' && (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => onAlertAcknowledge(well.id, alert.id)}
                                sx={{ borderColor: getAlertColor(alert.severity), color: getAlertColor(alert.severity) }}
                              >
                                Acknowledge
                              </Button>
                            )}
                            <Chip
                              label={alert.status}
                              size="small"
                              variant="outlined"
                              sx={{ borderColor: 'var(--border)' }}
                            />
                          </Box>
                        </ListItem>
                        {index < well.alerts.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* AI Analysis Tab */}
          {activeTab === 2 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    AI Predictions
                  </Typography>
                  {well.llmAnalysis.predictions.map((prediction, index) => (
                    <Box key={index} sx={{ mb: 2, p: 2, backgroundColor: 'var(--bg-secondary)', borderRadius: '8px' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {prediction.timeframe} Forecast
                        </Typography>
                        <Chip
                          label={`${(prediction.probability * 100).toFixed(0)}%`}
                          size="small"
                          color={prediction.probability > 0.7 ? 'error' : prediction.probability > 0.4 ? 'warning' : 'info'}
                        />
                      </Box>
                      <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
                        Event: {prediction.eventType}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
                        Mitigation: {prediction.mitigation}
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={prediction.confidence * 100}
                        sx={{
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: 'var(--bg-primary)',
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: 'var(--alert-info)'
                          }
                        }}
                      />
                      <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                        Confidence: {(prediction.confidence * 100).toFixed(0)}%
                      </Typography>
                    </Box>
                  ))}
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    AI Recommendations
                  </Typography>
                  <List>
                    {well.llmAnalysis.recommendations.map((recommendation, index) => (
                      <ListItem key={index} sx={{ px: 0 }}>
                        <ListItemIcon>
                          <CheckCircleIcon sx={{ color: 'var(--alert-info)' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={recommendation}
                          primaryTypographyProps={{
                            sx: { color: 'var(--text-primary)' }
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Charts Tab */}
          {activeTab === 3 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Depth vs Events
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={depthData} layout="horizontal">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis type="number" stroke="var(--text-secondary)" />
                      <YAxis dataKey="event" type="category" stroke="var(--text-secondary)" width={120} />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="depth"
                        fill="var(--alert-info)"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    NPT Breakdown
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <PieChart>
                      <Pie
                        data={nptData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={120}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {nptData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Well Schematic Tab */}
          {activeTab === 4 && (
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Paper sx={{ p: 3, backgroundColor: 'var(--bg-tertiary)' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Well Schematic - {well.id}
                  </Typography>
                  <Box sx={{ 
                    height: 600, 
                    backgroundColor: 'var(--bg-primary)', 
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    {/* Wellbore Schematic */}
                    <Box sx={{
                      position: 'absolute',
                      left: '50%',
                      top: '50px',
                      bottom: '50px',
                      width: '60px',
                      transform: 'translateX(-50%)',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '2px solid var(--border)',
                      borderRadius: '30px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      padding: '10px 0'
                    }}>
                      {/* Surface */}
                      <Box sx={{
                        width: '80px',
                        height: '20px',
                        backgroundColor: '#8B4513',
                        borderRadius: '10px',
                        marginBottom: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Typography variant="caption" sx={{ color: 'white', fontSize: '10px' }}>
                          Surface
                        </Typography>
                      </Box>

                      {/* Casing Sections */}
                      {[0.2, 0.4, 0.6, 0.8, 1.0].map((depthRatio, index) => {
                        const depth = well.metadata.currentDepth * depthRatio;
                        const hasAlert = well.alerts.some(alert => 
                          Math.abs(alert.depth - depth) < well.metadata.currentDepth * 0.1
                        );
                        
                        return (
                          <Box key={index} sx={{
                            width: '50px',
                            height: '80px',
                            backgroundColor: hasAlert ? 'var(--alert-warning)' : 'var(--bg-tertiary)',
                            border: `2px solid ${hasAlert ? 'var(--alert-critical)' : 'var(--border)'}`,
                            borderRadius: '25px',
                            marginBottom: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative'
                          }}>
                            <Typography variant="caption" sx={{ 
                              color: 'var(--text-primary)', 
                              fontSize: '8px',
                              textAlign: 'center'
                            }}>
                              {depth.toLocaleString()} ft
                            </Typography>
                            {hasAlert && (
                              <Box sx={{
                                position: 'absolute',
                                top: '-5px',
                                right: '-5px',
                                width: '12px',
                                height: '12px',
                                backgroundColor: 'var(--alert-critical)',
                                borderRadius: '50%',
                                animation: 'pulse 2s infinite'
                              }} />
                            )}
                          </Box>
                        );
                      })}

                      {/* Bit */}
                      <Box sx={{
                        width: '60px',
                        height: '30px',
                        backgroundColor: '#333',
                        borderRadius: '15px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Typography variant="caption" sx={{ color: 'white', fontSize: '8px' }}>
                          Bit
                        </Typography>
                      </Box>
                    </Box>

                    {/* Depth Scale */}
                    <Box sx={{
                      position: 'absolute',
                      right: '20px',
                      top: '50px',
                      bottom: '50px',
                      width: '40px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}>
                      {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((ratio, index) => (
                        <Box key={index} sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center'
                        }}>
                          <Typography variant="caption" sx={{ 
                            color: 'var(--text-secondary)', 
                            fontSize: '10px',
                            writingMode: 'vertical-rl',
                            textOrientation: 'mixed'
                          }}>
                            {(well.metadata.currentDepth * ratio).toLocaleString()} ft
                          </Typography>
                        </Box>
                      ))}
                    </Box>

                    {/* Alert Indicators */}
                    {well.alerts.map((alert, index) => {
                      const depthRatio = alert.depth / well.metadata.currentDepth;
                      const topPosition = 50 + (depthRatio * 500); // 500px is the wellbore height
                      
                      return (
                        <Box key={index} sx={{
                          position: 'absolute',
                          left: 'calc(50% + 40px)',
                          top: `${topPosition}px`,
                          backgroundColor: getAlertColor(alert.severity),
                          color: 'white',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          maxWidth: '150px',
                          zIndex: 10,
                          animation: 'pulse 2s infinite'
                        }}>
                          {alert.type.replace('_', ' ')}
                        </Box>
                      );
                    })}

                    {/* Current Depth Indicator */}
                    <Box sx={{
                      position: 'absolute',
                      left: 'calc(50% - 30px)',
                      top: '550px',
                      backgroundColor: 'var(--alert-info)',
                      color: 'white',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 600
                    }}>
                      Current: {well.metadata.currentDepth.toLocaleString()} ft MD
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          )}
        </Box>
      </DialogContent>

      {/* Action Panel */}
      <Box sx={{ 
        p: 2, 
        borderTop: '1px solid var(--border)',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        gap: 2,
        justifyContent: 'center'
      }}>
        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          sx={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        >
          Generate PDF Report
        </Button>
        <Button
          variant="outlined"
          startIcon={<NotificationsIcon />}
          sx={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        >
          Notify Response Team
        </Button>
        <Button
          variant="outlined"
          startIcon={<VisibilityIcon />}
          sx={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        >
          View Raw Data
        </Button>
        <Button
          variant="outlined"
          startIcon={<HistoryIcon />}
          sx={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        >
          Historical Analysis
        </Button>
        <Button
          variant="outlined"
          startIcon={<GetAppIcon />}
          sx={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        >
          Export to Excel
        </Button>
      </Box>
    </Dialog>
  );
};

export default WellDashboard;
