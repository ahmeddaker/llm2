import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Chip,
  Badge,
  Tooltip,
  Avatar
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications as NotificationsIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import { format } from 'date-fns';

const Header = ({ alertStats, onSidebarToggle, sidebarCollapsed }) => {
  const currentTime = new Date();



  return (
    <AppBar 
      position="static" 
      sx={{ 
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border)',
        boxShadow: '0 2px 8px var(--shadow)',
        marginLeft: sidebarCollapsed ? '60px' : '320px',
        width: `calc(100% - ${sidebarCollapsed ? '60px' : '320px'})`,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      <Toolbar sx={{ minHeight: '64px !important' }}>
        {/* Sidebar Toggle */}
        <IconButton
          edge="start"
          color="inherit"
          aria-label="toggle sidebar"
          onClick={onSidebarToggle}
          sx={{ 
            mr: 2,
            '&:hover': {
              backgroundColor: 'var(--bg-tertiary)'
            }
          }}
        >
          <MenuIcon />
        </IconButton>

        {/* Logo and Title */}
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
          <TimelineIcon sx={{ mr: 1, color: 'var(--alert-info)' }} />
          <Typography 
            variant="h6" 
            component="div" 
            sx={{ 
              fontWeight: 600,
              color: 'var(--text-primary)',
              fontFamily: 'Inter, sans-serif'
            }}
          >
            RigSense 42
          </Typography>
          <Chip 
            label="LIVE" 
            size="small" 
            color="success" 
            sx={{ 
              ml: 2,
              fontSize: '0.7rem',
              fontWeight: 600,
              animation: 'pulse 2s infinite'
            }} 
          />
        </Box>

        {/* Alert Statistics */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 3 }}>
          {alertStats.critical > 0 && (
            <Tooltip title={`${alertStats.critical} Critical Alerts`}>
              <Badge badgeContent={alertStats.critical} color="error">
                <Chip
                  icon={<ErrorIcon />}
                  label="Critical"
                  size="small"
                  color="error"
                  variant="outlined"
                  sx={{ 
                    borderColor: 'var(--alert-critical)',
                    color: 'var(--alert-critical)',
                    '& .MuiChip-icon': {
                      color: 'var(--alert-critical)'
                    }
                  }}
                />
              </Badge>
            </Tooltip>
          )}

          {alertStats.warning > 0 && (
            <Tooltip title={`${alertStats.warning} Warning Alerts`}>
              <Badge badgeContent={alertStats.warning} color="warning">
                <Chip
                  icon={<WarningIcon />}
                  label="Warning"
                  size="small"
                  color="warning"
                  variant="outlined"
                  sx={{ 
                    borderColor: 'var(--alert-warning)',
                    color: 'var(--alert-warning)',
                    '& .MuiChip-icon': {
                      color: 'var(--alert-warning)'
                    }
                  }}
                />
              </Badge>
            </Tooltip>
          )}

          {alertStats.info > 0 && (
            <Tooltip title={`${alertStats.info} Info Alerts`}>
              <Badge badgeContent={alertStats.info} color="info">
                <Chip
                  icon={<InfoIcon />}
                  label="Info"
                  size="small"
                  color="info"
                  variant="outlined"
                  sx={{ 
                    borderColor: 'var(--alert-info)',
                    color: 'var(--alert-info)',
                    '& .MuiChip-icon': {
                      color: 'var(--alert-info)'
                    }
                  }}
                />
              </Badge>
            </Tooltip>
          )}

          {alertStats.total === 0 && (
            <Tooltip title="All Systems Normal">
              <Chip
                icon={<CheckCircleIcon />}
                label="Normal"
                size="small"
                color="success"
                variant="outlined"
                sx={{ 
                  borderColor: 'var(--alert-success)',
                  color: 'var(--alert-success)',
                  '& .MuiChip-icon': {
                    color: 'var(--alert-success)'
                  }
                }}
              />
            </Tooltip>
          )}
        </Box>

        {/* Time and Date */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', mr: 2 }}>
          <Typography 
            variant="body2" 
            sx={{ 
              color: 'var(--text-primary)',
              fontWeight: 500,
              fontFamily: 'JetBrains Mono, monospace'
            }}
          >
            {format(currentTime, 'HH:mm:ss')}
          </Typography>
          <Typography 
            variant="caption" 
            sx={{ 
              color: 'var(--text-secondary)',
              fontFamily: 'Inter, sans-serif'
            }}
          >
            {format(currentTime, 'MMM dd, yyyy')}
          </Typography>
        </Box>

        {/* Notifications */}
        <Tooltip title="Notifications">
          <IconButton 
            color="inherit"
            sx={{ 
              '&:hover': {
                backgroundColor: 'var(--bg-tertiary)'
              }
            }}
          >
            <Badge badgeContent={alertStats.total} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
        </Tooltip>

        {/* User Avatar */}
        <Tooltip title="User Profile">
          <Avatar 
            sx={{ 
              ml: 2,
              width: 32,
              height: 32,
              backgroundColor: 'var(--alert-info)',
              fontSize: '0.875rem',
              fontWeight: 600
            }}
          >
            SA
          </Avatar>
        </Tooltip>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
