import React, { useState, useMemo } from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Collapse,
  Typography,
  TextField,
  FormControl,
  Select,
  MenuItem,
  Chip,
  Badge,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  ExpandLess,
  ExpandMore,
  Search as SearchIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  LocationOn as LocationIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon
} from '@mui/icons-material';
import { AlertSeverity } from '../types';

const Sidebar = ({
  wells,
  selectedWell,
  onWellSelect,
  collapsed,
  searchTerm,
  onSearchChange,
  filterStatus,
  onFilterChange,
  alertStats,
  onSidebarToggle
}) => {
  const [expandedProvinces, setExpandedProvinces] = useState(new Set(['Eastern Province', 'North Sea']));
  const [expandedCountries, setExpandedCountries] = useState(new Set(['Saudi Arabia', 'Norway']));

  // Group wells by country and province
  const groupedWells = useMemo(() => {
    const groups = {};
    wells.forEach(well => {
      // Skip wells that don't have the required structure
      if (!well || !well.metadata) {
        console.warn('Well missing required structure:', well);
        return;
      }
      
      // Handle Volve wells (North Sea) vs Saudi wells
      let country, province;
      
      if (well.volveData) {
        // Volve wells are in the North Sea
        country = 'Norway';
        province = 'North Sea';
      } else {
        // Saudi wells
        country = well.metadata.country || 'Saudi Arabia';
        province = well.metadata.province || 'Unknown Province';
      }
      
      if (!groups[country]) {
        groups[country] = {};
      }
      if (!groups[country][province]) {
        groups[country][province] = [];
      }
      groups[country][province].push(well);
    });
    return groups;
  }, [wells]);

  const handleCountryToggle = (country) => {
    const newExpanded = new Set(expandedCountries);
    if (newExpanded.has(country)) {
      newExpanded.delete(country);
    } else {
      newExpanded.add(country);
    }
    setExpandedCountries(newExpanded);
  };

  const handleProvinceToggle = (province) => {
    const newExpanded = new Set(expandedProvinces);
    if (newExpanded.has(province)) {
      newExpanded.delete(province);
    } else {
      newExpanded.add(province);
    }
    setExpandedProvinces(newExpanded);
  };

  const getWellStatusIcon = (well) => {
    const alerts = well.alerts || [];
    const majorAlerts = alerts.filter(a => a.severityLevel === 'MAJOR');
    const warningAlerts = alerts.filter(a => a.severityLevel === 'WARNING');
    const notificationAlerts = alerts.filter(a => a.severityLevel === 'NOTIFICATION');
    
    if (majorAlerts.length > 0) {
      return <ErrorIcon sx={{ color: 'var(--alert-critical)' }} />;
    }
    if (warningAlerts.length > 0) {
      return <WarningIcon sx={{ color: 'var(--alert-warning)' }} />;
    }
    if (notificationAlerts.length > 0) {
      return <InfoIcon sx={{ color: 'var(--alert-info)' }} />;
    }
    return <CheckCircleIcon sx={{ color: 'var(--alert-success)' }} />;
  };

  const getWellStatusColor = (well) => {
    const alerts = well.alerts || [];
    const majorAlerts = alerts.filter(a => a.severityLevel === 'MAJOR');
    const warningAlerts = alerts.filter(a => a.severityLevel === 'WARNING');
    const notificationAlerts = alerts.filter(a => a.severityLevel === 'NOTIFICATION');
    
    if (majorAlerts.length > 0) return 'var(--alert-critical)';
    if (warningAlerts.length > 0) return 'var(--alert-warning)';
    if (notificationAlerts.length > 0) return 'var(--alert-info)';
    return 'var(--alert-success)';
  };

  const drawerWidth = collapsed ? 60 : 320;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          backgroundColor: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border)',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflowX: 'hidden'
        }
      }}
    >
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {!collapsed ? (
            <>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  Wells Overview
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                  {wells.length} active wells
                </Typography>
              </Box>
              <IconButton
                onClick={onSidebarToggle}
                sx={{ 
                  color: 'var(--text-secondary)',
                  '&:hover': { backgroundColor: 'var(--bg-tertiary)' }
                }}
              >
                <ChevronLeftIcon />
              </IconButton>
            </>
          ) : (
            <IconButton
              onClick={onSidebarToggle}
              sx={{ 
                color: 'var(--text-secondary)',
                '&:hover': { backgroundColor: 'var(--bg-tertiary)' }
              }}
            >
              <ChevronRightIcon />
            </IconButton>
          )}
        </Box>

        {/* Search and Filter */}
        {!collapsed && (
          <Box sx={{ p: 2, borderBottom: '1px solid var(--border)' }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search wells..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ color: 'var(--text-secondary)', mr: 1 }} />,
                sx: {
                  backgroundColor: 'var(--bg-primary)',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--border)'
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--border-light)'
                  },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--alert-info)'
                  }
                }
              }}
              sx={{ mb: 2 }}
            />

            <FormControl fullWidth size="small">
              <Select
                value={filterStatus}
                onChange={(e) => onFilterChange(e.target.value)}
                displayEmpty
                sx={{
                  backgroundColor: 'var(--bg-primary)',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--border)'
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--border-light)'
                  },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--alert-info)'
                  }
                }}
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="critical">Critical</MenuItem>
                <MenuItem value="warning">Warning</MenuItem>
                <MenuItem value="info">Info</MenuItem>
                <MenuItem value="normal">Normal</MenuItem>
              </Select>
            </FormControl>
          </Box>
        )}

        {/* Wells List */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <List sx={{ p: 0 }}>
            {Object.entries(groupedWells).map(([country, provinces]) => (
              <React.Fragment key={country}>
                {/* Country Level */}
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => handleCountryToggle(country)}
                    sx={{
                      backgroundColor: expandedCountries.has(country) ? 'var(--bg-tertiary)' : 'transparent',
                      '&:hover': {
                        backgroundColor: 'var(--bg-tertiary)'
                      }
                    }}
                  >
                    {!collapsed && (
                      <>
                        <ListItemIcon>
                          <LocationIcon sx={{ color: 'var(--text-secondary)' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={country}
                          primaryTypographyProps={{
                            sx: { fontWeight: 600, color: 'var(--text-primary)' }
                          }}
                        />
                        {expandedCountries.has(country) ? <ExpandLess /> : <ExpandMore />}
                      </>
                    )}
                  </ListItemButton>
                </ListItem>

                {/* Province Level */}
                <Collapse in={expandedCountries.has(country)} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding>
                    {Object.entries(provinces).map(([province, provinceWells]) => (
                      <React.Fragment key={province}>
                        <ListItem disablePadding>
                          <ListItemButton
                            onClick={() => handleProvinceToggle(province)}
                            sx={{
                              pl: collapsed ? 2 : 4,
                              backgroundColor: expandedProvinces.has(province) ? 'var(--bg-tertiary)' : 'transparent',
                              '&:hover': {
                                backgroundColor: 'var(--bg-tertiary)'
                              }
                            }}
                          >
                            {!collapsed && (
                              <>
                                <ListItemText
                                  primary={province}
                                  primaryTypographyProps={{
                                    sx: { fontWeight: 500, color: 'var(--text-secondary)' }
                                  }}
                                />
                                <Chip
                                  label={provinceWells.length}
                                  size="small"
                                  sx={{
                                    backgroundColor: 'var(--bg-primary)',
                                    color: 'var(--text-secondary)',
                                    fontSize: '0.75rem'
                                  }}
                                />
                                {expandedProvinces.has(province) ? <ExpandLess /> : <ExpandMore />}
                              </>
                            )}
                          </ListItemButton>
                        </ListItem>

                        {/* Well Level */}
                        <Collapse in={expandedProvinces.has(province)} timeout="auto" unmountOnExit>
                          <List component="div" disablePadding>
                            {provinceWells.map((well) => (
                              <ListItem
                                key={well.id}
                                disablePadding
                                sx={{
                                  backgroundColor: selectedWell?.id === well.id ? 'var(--bg-tertiary)' : 'transparent'
                                }}
                              >
                                <ListItemButton
                                  onClick={() => onWellSelect(well)}
                                  sx={{
                                    pl: collapsed ? 2 : 6,
                                    transition: 'all 0.2s ease',
                                    '&:hover': {
                                      backgroundColor: 'var(--bg-tertiary)',
                                      transform: 'translateX(4px)'
                                    },
                                    '&:active': {
                                      transform: 'translateX(2px)',
                                      backgroundColor: 'var(--alert-info)',
                                      color: 'white'
                                    }
                                  }}
                                >
                                  {!collapsed ? (
                                    <>
                                      <ListItemIcon>
                                        {getWellStatusIcon(well)}
                                      </ListItemIcon>
                                      <ListItemText
                                        primary={
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Typography
                                              variant="body2"
                                              sx={{
                                                fontWeight: 500,
                                                color: 'var(--text-primary)'
                                              }}
                                            >
                                              {well.id}
                                            </Typography>
                                            <Chip
                                              label={(well.metadata.status || 'UNKNOWN').replace('_', ' ')}
                                              size="small"
                                              sx={{
                                                backgroundColor: 'var(--bg-primary)',
                                                color: 'var(--text-secondary)',
                                                fontSize: '0.6rem',
                                                height: 16
                                              }}
                                            />
                                          </Box>
                                        }
                                        secondary={
                                          <Typography
                                            variant="caption"
                                            sx={{ color: 'var(--text-muted)' }}
                                          >
                                            {(well.metadata.currentDepth || 0).toLocaleString()} ft MD
                                          </Typography>
                                        }
                                      />
                                      <ListItemSecondaryAction>
                                        {(well.alerts || []).length > 0 && (
                                          <Badge
                                            badgeContent={(well.alerts || []).length}
                                            color="error"
                                            sx={{
                                              '& .MuiBadge-badge': {
                                                backgroundColor: getWellStatusColor(well)
                                              }
                                            }}
                                          >
                                            <Box sx={{ width: 8, height: 8 }} />
                                          </Badge>
                                        )}
                                      </ListItemSecondaryAction>
                                    </>
                                  ) : (
                                    <Tooltip title={`${well.id} - ${(well.alerts || []).length} alerts`} placement="right">
                                      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                        {getWellStatusIcon(well)}
                                      </Box>
                                    </Tooltip>
                                  )}
                                </ListItemButton>
                              </ListItem>
                            ))}
                          </List>
                        </Collapse>
                      </React.Fragment>
                    ))}
                  </List>
                </Collapse>
              </React.Fragment>
            ))}
          </List>
        </Box>

        {/* Footer */}
        {!collapsed && (
          <Box sx={{ p: 2, borderTop: '1px solid var(--border)' }}>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
              Last updated: {new Date().toLocaleTimeString()}
            </Typography>
          </Box>
        )}
      </Box>
    </Drawer>
  );
};

export default Sidebar;
