import React, { useMemo } from 'react';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent
} from '@mui/lab';
import {
  Box,
  Typography,
  Paper,
  Chip,
  Card,
  CardContent,
  Grid,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import {
  Build as BuildIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Pause as PauseIcon,
  ExpandMore as ExpandMoreIcon
} from '@mui/icons-material';
import { format } from 'date-fns';

const ActivityTimeline = ({ activities, selectedDate }) => {
  // Process and filter activities
  const processedActivities = useMemo(() => {
    if (!activities || activities.length === 0) return [];
    
    let filteredActivities = activities;
    
    // Filter by selected date if provided
    if (selectedDate) {
      const targetDate = new Date(selectedDate);
      filteredActivities = activities.filter(activity => {
        const startDate = new Date(activity.dTimStart);
        const endDate = new Date(activity.dTimEnd);
        return startDate.toDateString() === targetDate.toDateString() ||
               endDate.toDateString() === targetDate.toDateString() ||
               (startDate <= targetDate && endDate >= targetDate);
      });
    }
    
    return filteredActivities
      .map(activity => ({
        ...activity,
        startTime: new Date(activity.dTimStart),
        endTime: new Date(activity.dTimEnd),
        duration: (new Date(activity.dTimEnd) - new Date(activity.dTimStart)) / (1000 * 60 * 60), // hours
        depth: parseFloat(activity.md) || 0
      }))
      .sort((a, b) => a.startTime - b.startTime);
  }, [activities, selectedDate]);

  // Activity statistics
  const stats = useMemo(() => {
    if (processedActivities.length === 0) return {};
    
    const totalDuration = processedActivities.reduce((sum, act) => sum + act.duration, 0);
    const drillingActivities = processedActivities.filter(act => 
      act.proprietaryCode?.includes('drilling'));
    const interruptionActivities = processedActivities.filter(act => 
      act.proprietaryCode?.includes('interruption'));
    const drillingTime = drillingActivities.reduce((sum, act) => sum + act.duration, 0);
    const nptTime = interruptionActivities.reduce((sum, act) => sum + act.duration, 0);
    
    return {
      totalActivities: processedActivities.length,
      totalDuration: totalDuration.toFixed(1),
      drillingTime: drillingTime.toFixed(1),
      nptTime: nptTime.toFixed(1),
      drillingPercentage: totalDuration > 0 ? ((drillingTime / totalDuration) * 100).toFixed(1) : 0,
      nptPercentage: totalDuration > 0 ? ((nptTime / totalDuration) * 100).toFixed(1) : 0
    };
  }, [processedActivities]);

  const getActivityIcon = (activity) => {
    if (activity.proprietaryCode?.includes('drilling')) {
      return <BuildIcon />;
    } else if (activity.proprietaryCode?.includes('interruption')) {
      return <PauseIcon />;
    } else if (activity.state === 'ok') {
      return <CheckCircleIcon />;
    } else {
      return <WarningIcon />;
    }
  };

  const getActivityColor = (activity) => {
    if (activity.proprietaryCode?.includes('drilling')) {
      return 'primary';
    } else if (activity.proprietaryCode?.includes('interruption')) {
      return 'warning';
    } else if (activity.state === 'ok') {
      return 'success';
    } else {
      return 'error';
    }
  };

  const getActivityTypeLabel = (proprietaryCode) => {
    if (!proprietaryCode) return 'Unknown';
    
    const parts = proprietaryCode.split(' -- ');
    if (parts.length >= 2) {
      return parts.map(part => 
        part.split(' ').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ')
      ).join(' - ');
    }
    
    return proprietaryCode.split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (!activities || activities.length === 0) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="body1" color="text.secondary">
          No activity data available
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      {/* Statistics Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Total Activities</Typography>
              <Typography variant="h6">{stats.totalActivities}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Total Time</Typography>
              <Typography variant="h6">{stats.totalDuration} hrs</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Drilling Time</Typography>
              <Typography variant="h6" color="primary.main">
                {stats.drillingTime} hrs ({stats.drillingPercentage}%)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">NPT</Typography>
              <Typography variant="h6" color="warning.main">
                {stats.nptTime} hrs ({stats.nptPercentage}%)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {processedActivities.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No activities found for the selected date
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Activity Timeline
            {selectedDate && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {format(new Date(selectedDate), 'MMMM dd, yyyy')}
              </Typography>
            )}
          </Typography>
          
          <Timeline>
            {processedActivities.map((activity, index) => (
              <TimelineItem key={index}>
                <TimelineOppositeContent sx={{ m: 'auto 0' }} variant="body2" color="text.secondary">
                  <Typography variant="caption" display="block">
                    {format(activity.startTime, 'HH:mm')} - {format(activity.endTime, 'HH:mm')}
                  </Typography>
                  <Typography variant="caption" display="block">
                    {activity.duration.toFixed(1)} hrs
                  </Typography>
                  <Typography variant="caption" display="block">
                    {activity.depth.toFixed(0)} m MD
                  </Typography>
                </TimelineOppositeContent>
                
                <TimelineSeparator>
                  <TimelineDot color={getActivityColor(activity)}>
                    {getActivityIcon(activity)}
                  </TimelineDot>
                  {index < processedActivities.length - 1 && <TimelineConnector />}
                </TimelineSeparator>
                
                <TimelineContent sx={{ py: '12px', px: 2 }}>
                  <Accordion>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Box sx={{ width: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Chip
                            label={getActivityTypeLabel(activity.proprietaryCode)}
                            size="small"
                            color={getActivityColor(activity)}
                            variant="outlined"
                          />
                          {activity.stateDetailActivity && activity.stateDetailActivity !== 'success' && (
                            <Chip
                              label={activity.stateDetailActivity}
                              size="small"
                              color="warning"
                              variant="filled"
                            />
                          )}
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          {activity.comments?.substring(0, 100)}
                          {activity.comments?.length > 100 && '...'}
                        </Typography>
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Box sx={{ pl: 2 }}>
                        <Typography variant="body2" sx={{ mb: 2 }}>
                          {activity.comments}
                        </Typography>
                        
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary">
                              Phase
                            </Typography>
                            <Typography variant="body2">
                              {activity.phase || 'Not specified'}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary">
                              State
                            </Typography>
                            <Typography variant="body2">
                              {activity.state} - {activity.stateDetailActivity}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary">
                              Start Time
                            </Typography>
                            <Typography variant="body2">
                              {format(activity.startTime, 'MMM dd, yyyy HH:mm:ss')}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary">
                              End Time
                            </Typography>
                            <Typography variant="body2">
                              {format(activity.endTime, 'MMM dd, yyyy HH:mm:ss')}
                            </Typography>
                          </Grid>
                        </Grid>
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        </Paper>
      )}
    </Box>
  );
};

export default ActivityTimeline;
