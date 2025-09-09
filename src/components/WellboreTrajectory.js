import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ScatterChart,
  Scatter
} from 'recharts';
import { Box, Typography, Paper, Grid, Card, CardContent } from '@mui/material';

const WellboreTrajectory = ({ surveyStations, currentDepth = 0 }) => {
  // Process survey data for visualization
  const trajectoryData = useMemo(() => {
    if (!surveyStations || surveyStations.length === 0) return [];
    
    return surveyStations
      .map(station => ({
        md: parseFloat(station.md) || 0,
        tvd: parseFloat(station.tvd) || 0,
        inclination: parseFloat(station.incl) || 0,
        azimuth: parseFloat(station.azi) || 0,
        timestamp: station.dTim,
        isCurrent: Math.abs(parseFloat(station.md) - currentDepth) < 50 // Within 50m of current depth
      }))
      .sort((a, b) => a.md - b.md);
  }, [surveyStations, currentDepth]);

  // Calculate horizontal displacement for trajectory plot
  const trajectoryWithDisplacement = useMemo(() => {
    const result = [];
    let cumulativeNorthing = 0;
    let cumulativeEasting = 0;
    
    trajectoryData.forEach((point, index) => {
      if (index === 0) {
        result.push({ ...point, northing: 0, easting: 0 });
        return;
      }
      
      const prevPoint = trajectoryData[index - 1];
      const deltaDepth = point.md - prevPoint.md;
      const avgInclination = (point.inclination + prevPoint.inclination) / 2;
      const avgAzimuth = (point.azimuth + prevPoint.azimuth) / 2;
      
      // Convert to radians
      const inclRad = (avgInclination * Math.PI) / 180;
      const aziRad = (avgAzimuth * Math.PI) / 180;
      
      // Calculate displacement
      const horizontalDisplacement = deltaDepth * Math.sin(inclRad);
      const deltaNorthing = horizontalDisplacement * Math.cos(aziRad);
      const deltaEasting = horizontalDisplacement * Math.sin(aziRad);
      
      cumulativeNorthing += deltaNorthing;
      cumulativeEasting += deltaEasting;
      
      result.push({
        ...point,
        northing: cumulativeNorthing,
        easting: cumulativeEasting
      });
    });
    
    return result;
  }, [trajectoryData]);

  const stats = useMemo(() => {
    if (trajectoryData.length === 0) return {};
    
    const maxDepth = Math.max(...trajectoryData.map(p => p.md));
    const maxTVD = Math.max(...trajectoryData.map(p => p.tvd));
    const maxInclination = Math.max(...trajectoryData.map(p => p.inclination));
    const currentPoint = trajectoryData.find(p => p.isCurrent) || trajectoryData[trajectoryData.length - 1];
    
    return {
      maxDepth: maxDepth.toFixed(1),
      maxTVD: maxTVD.toFixed(1),
      maxInclination: maxInclination.toFixed(1),
      currentInclination: currentPoint?.inclination?.toFixed(1) || '0',
      currentAzimuth: currentPoint?.azimuth?.toFixed(1) || '0',
      totalPoints: trajectoryData.length
    };
  }, [trajectoryData]);

  if (!surveyStations || surveyStations.length === 0) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="body1" color="text.secondary">
          No survey station data available
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      {/* Statistics Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Max Depth</Typography>
              <Typography variant="h6">{stats.maxDepth} m</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Max TVD</Typography>
              <Typography variant="h6">{stats.maxTVD} m</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Max Inclination</Typography>
              <Typography variant="h6">{stats.maxInclination}°</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Survey Points</Typography>
              <Typography variant="h6">{stats.totalPoints}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* Depth vs TVD Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Wellbore Profile (MD vs TVD)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trajectoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="md" 
                  label={{ value: 'Measured Depth (m)', position: 'insideBottom', offset: -10 }}
                />
                <YAxis 
                  dataKey="tvd"
                  label={{ value: 'True Vertical Depth (m)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  formatter={(value, name) => [
                    `${parseFloat(value).toFixed(1)} m`, 
                    name === 'tvd' ? 'TVD' : name
                  ]}
                  labelFormatter={(label) => `MD: ${parseFloat(label).toFixed(1)} m`}
                />
                <Line 
                  type="monotone" 
                  dataKey="tvd" 
                  stroke="#2196f3" 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#2196f3' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>



        {/* Horizontal Trajectory */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Horizontal Trajectory (Top View)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart data={trajectoryWithDisplacement}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="easting" 
                  type="number"
                  label={{ value: 'Easting (m)', position: 'insideBottom', offset: -10 }}
                />
                <YAxis 
                  dataKey="northing" 
                  type="number"
                  label={{ value: 'Northing (m)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  formatter={(value, name) => [
                    `${parseFloat(value).toFixed(1)} m`, 
                    name === 'northing' ? 'Northing' : 'Easting'
                  ]}
                  labelFormatter={() => 'Position'}
                />
                <Scatter 
                  dataKey="northing" 
                  fill="#4caf50"
                />
                <Line 
                  type="monotone" 
                  dataKey="northing" 
                  stroke="#4caf50" 
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>



        {/* Combined Inclination & Azimuth vs Measured Depth */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Inclination & Azimuth vs Measured Depth
            </Typography>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={trajectoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="md" 
                  label={{ value: 'Measured Depth (m)', position: 'insideBottom', offset: -10 }}
                />
                <YAxis 
                  yAxisId="inclination"
                  orientation="left"
                  label={{ value: 'Inclination (°)', angle: -90, position: 'insideLeft' }}
                  domain={[0, 'dataMax + 10']}
                />
                <YAxis 
                  yAxisId="azimuth"
                  orientation="right"
                  label={{ value: 'Azimuth (°)', angle: 90, position: 'insideRight' }}
                  domain={[0, 360]}
                />
                <Tooltip 
                  formatter={(value, name) => [
                    `${parseFloat(value).toFixed(1)}°`, 
                    name === 'inclination' ? 'Inclination' : 'Azimuth'
                  ]}
                  labelFormatter={(label) => `MD: ${parseFloat(label).toFixed(1)} m`}
                />
                <Line 
                  yAxisId="inclination"
                  type="monotone" 
                  dataKey="inclination" 
                  stroke="#ff9800" 
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, fill: '#ff9800' }}
                  name="inclination"
                />
                <Line 
                  yAxisId="azimuth"
                  type="monotone" 
                  dataKey="azimuth" 
                  stroke="#9c27b0" 
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, fill: '#9c27b0' }}
                  name="azimuth"
                />
              </LineChart>
            </ResponsiveContainer>
            
            {/* Legend */}
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, mt: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 20, height: 3, backgroundColor: '#ff9800' }} />
                <Typography variant="body2">Inclination (°)</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 20, height: 3, backgroundColor: '#9c27b0' }} />
                <Typography variant="body2">Azimuth (°)</Typography>
              </Box>
            </Box>
            
            {/* Analysis Summary */}
            <Box sx={{ mt: 2, p: 2, backgroundColor: 'action.hover', borderRadius: 1 }}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                Directional Drilling Analysis
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">Max Inclination</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {stats.maxInclination}° @ {trajectoryData.find(p => p.inclination === Math.max(...trajectoryData.map(d => d.inclination)))?.md?.toFixed(1) || 0}m MD
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">Current Inclination</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {stats.currentInclination}°
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">Current Azimuth</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {stats.currentAzimuth}°
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">Well Type</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {parseFloat(stats.maxInclination) > 45 ? 'Deviated' : parseFloat(stats.maxInclination) > 10 ? 'Directional' : 'Vertical'}
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Current Position Info */}
      {currentDepth > 0 && (
        <Paper sx={{ p: 2, mt: 2, backgroundColor: 'action.hover' }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Current Position
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={6} sm={3}>
              <Typography variant="body2" color="text.secondary">Inclination</Typography>
              <Typography variant="h6">{stats.currentInclination}°</Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="body2" color="text.secondary">Azimuth</Typography>
              <Typography variant="h6">{stats.currentAzimuth}°</Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="body2" color="text.secondary">Measured Depth</Typography>
              <Typography variant="h6">{currentDepth.toFixed(1)} m</Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="body2" color="text.secondary">Survey Points</Typography>
              <Typography variant="h6">{stats.totalPoints}</Typography>
            </Grid>
          </Grid>
        </Paper>
      )}
    </Box>
  );
};

export default WellboreTrajectory;
