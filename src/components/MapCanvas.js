import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Box, Typography, Chip, Badge, Button } from '@mui/material';
import { AlertSeverity } from '../types';
import { Visibility as VisibilityIcon } from '@mui/icons-material';
import 'leaflet/dist/leaflet.css';
import './MapCanvas.css';

// Fix for default markers in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom well marker icon
const createWellIcon = (size, color, hasCriticalAlert = false, isSelected = false) => {
  return L.divIcon({
    className: 'custom-well-marker',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background-color: ${color};
        border: ${isSelected ? '3px' : '2px'} solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        ${hasCriticalAlert || isSelected ? 'animation: pulse 2s infinite;' : ''}
      ">
        <div style="
          width: ${size * 0.6}px;
          height: ${size * 0.6}px;
          background-color: white;
          border-radius: 50%;
          opacity: 0.8;
        "></div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2]
  });
};

// Enhanced map controller with smooth animations and popup management
const MapController = ({ selectedWell, sidebarCollapsed, onAnimationComplete }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedWell) {
      const coordinates = selectedWell.location 
        ? [selectedWell.location.lat, selectedWell.location.lng] 
        : selectedWell.coordinates;
      
      // Close all existing popups first
      map.closePopup();
      
      // Get current zoom level and position
      const currentZoom = map.getZoom();
      const currentCenter = map.getCenter();
      const distance = map.distance(currentCenter, coordinates);
      
      // Determine optimal zoom level based on well type and alerts
      const alertCount = (selectedWell.alerts || []).length;
      const baseZoom = 8; // Increased from 6 for better detail
      const targetZoom = Math.min(baseZoom + (alertCount > 0 ? 1 : 0), 12);
      
      // Enhanced animation logic with different strategies
      if (distance < 30000) { // Within 30km - direct animation
        map.setView(coordinates, targetZoom, {
          animate: true,
          duration: 1.0,
          easeLinearity: 0.1 // Smoother easing
        });
        
        // Notify completion
        setTimeout(() => {
          onAnimationComplete && onAnimationComplete();
        }, 1100);
        
      } else if (distance < 200000) { // Medium distance - gentle zoom out/in
        const intermediateZoom = Math.max(currentZoom - 2, 4);
        
        // Gentle zoom out
        map.setView(currentCenter, intermediateZoom, {
          animate: true,
          duration: 0.5,
          easeLinearity: 0.2
        });
        
        // Pan to target location
        setTimeout(() => {
          map.setView(coordinates, intermediateZoom, {
            animate: true,
            duration: 0.8,
            easeLinearity: 0.1
          });
        }, 550);
        
        // Final zoom in
        setTimeout(() => {
          map.setView(coordinates, targetZoom, {
            animate: true,
            duration: 0.7,
            easeLinearity: 0.1
          });
        }, 1400);
        
        // Notify completion
        setTimeout(() => {
          onAnimationComplete && onAnimationComplete();
        }, 2200);
        
      } else { // Long distance - dramatic zoom out/in
        const intermediateZoom = Math.max(Math.min(currentZoom - 4, 3), 2);
        
        // Dramatic zoom out
        map.setView(currentCenter, intermediateZoom, {
          animate: true,
          duration: 0.8,
          easeLinearity: 0.25
        });
        
        // Pan to target with slight delay
        setTimeout(() => {
          map.setView(coordinates, intermediateZoom, {
            animate: true,
            duration: 1.2,
            easeLinearity: 0.1
          });
        }, 900);
        
        // Final zoom in with emphasis
        setTimeout(() => {
          map.setView(coordinates, targetZoom, {
            animate: true,
            duration: 1.0,
            easeLinearity: 0.05
          });
        }, 2200);
        
        // Notify completion
        setTimeout(() => {
          onAnimationComplete && onAnimationComplete();
        }, 3300);
      }
    }
  }, [selectedWell, map, onAnimationComplete]);

  useEffect(() => {
    // Smooth sidebar adjustment
    setTimeout(() => {
      map.invalidateSize();
    }, 300); // Wait for sidebar animation to complete
  }, [sidebarCollapsed, map]);

  return null;
};

const MapCanvas = ({ wells, selectedWell, onWellSelect, sidebarCollapsed, onOpenDashboard }) => {
  const mapRef = useRef(null);
  const [hoveredWell, setHoveredWell] = useState(null);
  const [wellPopup, setWellPopup] = useState(null);
  const [animationInProgress, setAnimationInProgress] = useState(false);

  // Center on Dhahran, Eastern Province, Saudi Arabia
  const defaultCenter = [26.2041, 50.1033]; // Dhahran coordinates
  const defaultZoom = 8;

  const getWellMarkerColor = (well) => {
    const alerts = well.alerts || [];
    const majorAlerts = alerts.filter(a => a.severityLevel === 'MAJOR');
    const warningAlerts = alerts.filter(a => a.severityLevel === 'WARNING');
    const notificationAlerts = alerts.filter(a => a.severityLevel === 'NOTIFICATION');
    
    if (majorAlerts.length > 0) return 'var(--alert-critical)';
    if (warningAlerts.length > 0) return 'var(--alert-warning)';
    if (notificationAlerts.length > 0) return 'var(--alert-info)';
    return 'var(--alert-success)';
  };

  const getWellMarkerSize = (well) => {
    const totalAlerts = (well.alerts || []).length;
    if (totalAlerts === 0) return 12;
    if (totalAlerts <= 2) return 16;
    if (totalAlerts <= 5) return 20;
    return 24;
  };

  const handleMarkerClick = (well) => {
    // Don't allow interaction during animation
    if (animationInProgress) return;
    
    // Clear existing popup and start animation
    setWellPopup(null);
    setAnimationInProgress(true);
    
    // Call onWellSelect for map zooming
    onWellSelect(well);
  };

  const handleOpenDashboard = (well) => {
    if (onOpenDashboard) {
      onOpenDashboard(well);
    }
    setWellPopup(null);
  };

  // Make dashboard opening function available globally for popup buttons
  useEffect(() => {
    window.openWellDashboard = (wellId) => {
      const well = wells.find(w => w.id === wellId);
      if (well && onOpenDashboard) {
        onOpenDashboard(well);
        setWellPopup(null); // Close popup after opening dashboard
      }
    };
    
    return () => {
      delete window.openWellDashboard;
    };
  }, [wells, onOpenDashboard]);



  const handleAnimationComplete = () => {
    setAnimationInProgress(false);
    // Show popup after animation completes
    if (selectedWell) {
      setWellPopup(selectedWell);
    }
  };

  // Handle well selection from sidebar
  useEffect(() => {
    if (selectedWell) {
      // Clear existing popup immediately
      setWellPopup(null);
      setAnimationInProgress(true);
      
      // Fallback: Show popup after a reasonable delay if animation callback doesn't work
      const fallbackTimer = setTimeout(() => {
        if (animationInProgress) {
          setWellPopup(selectedWell);
          setAnimationInProgress(false);
        }
      }, 4000); // 4 seconds fallback
      
      return () => clearTimeout(fallbackTimer);
    } else {
      // Clear popup when no well is selected
      setWellPopup(null);
      setAnimationInProgress(false);
    }
  }, [selectedWell, animationInProgress]);



  // Close popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wellPopup && !event.target.closest('.leaflet-popup')) {
        setWellPopup(null);
        // Also close any open popups on the map
        const map = mapRef.current;
        if (map) {
          map.closePopup();
        }
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [wellPopup]);

  // Ensure popup opens when wellPopup state changes
  useEffect(() => {
    if (wellPopup && !animationInProgress) {
      // Use a longer delay to ensure animation is complete and map is stable
      const timer = setTimeout(() => {
        const map = mapRef.current;
        if (map && wellPopup) {
          // Close any existing popups first
          map.closePopup();
          
          // Create and open popup manually using Leaflet API
          const coordinates = wellPopup.location 
            ? [wellPopup.location.lat, wellPopup.location.lng] 
            : wellPopup.coordinates;
          
          const popup = L.popup({
            closeButton: true,
            autoClose: false,
            closeOnClick: false,
            className: "enhanced-popup",
            autoPan: true,
            autoPanPadding: [50, 50]
          })
          .setLatLng(coordinates)
          .setContent(`
            <div style="min-width: 200px; max-width: 250px; font-family: 'Roboto', sans-serif;">
              <h6 style="font-weight: 600; margin-bottom: 8px; font-size: 1rem; color: #1976d2; margin: 0 0 8px 0;">
                ${wellPopup.id}
              </h6>
              <p style="color: #666; margin-bottom: 8px; font-size: 0.85rem; margin: 0 0 8px 0;">
                ${wellPopup.volveData ? 'North Sea, Norway' : `${wellPopup.metadata.province || 'Unknown'}, ${wellPopup.metadata.country || 'Unknown'}`}
              </p>
              <p style="margin-bottom: 8px; font-size: 0.85rem; margin: 0 0 8px 0;">
                <strong>Depth:</strong> ${(wellPopup.metadata.currentDepth || 0).toLocaleString()} ft MD
              </p>
              ${wellPopup.metadata.totalDepth ? `
                <p style="margin-bottom: 8px; font-size: 0.85rem; margin: 0 0 8px 0;">
                  <strong>TD:</strong> ${wellPopup.metadata.totalDepth.toLocaleString()} ft
                </p>
              ` : ''}
              <div style="display: flex; gap: 4px; margin-bottom: 16px; flex-wrap: wrap;">
                <span style="background: #e3f2fd; color: #1976d2; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem;">
                  ${(wellPopup.metadata.status || 'UNKNOWN').replace('_', ' ')}
                </span>
                ${(() => {
                  const alerts = wellPopup.alerts || [];
                  const majorAlerts = alerts.filter(a => a.severityLevel === 'MAJOR');
                  const warningAlerts = alerts.filter(a => a.severityLevel === 'WARNING');
                  const notificationAlerts = alerts.filter(a => a.severityLevel === 'NOTIFICATION');
                  
                  let alertHtml = '';
                  if (majorAlerts.length > 0) {
                    alertHtml += `<span style="background: #d32f2f; color: white; padding: 2px 6px; border-radius: 10px; font-size: 0.7rem; margin-right: 2px;">${majorAlerts.length}</span>`;
                  }
                  if (warningAlerts.length > 0) {
                    alertHtml += `<span style="background: #f57c00; color: white; padding: 2px 6px; border-radius: 10px; font-size: 0.7rem; margin-right: 2px;">${warningAlerts.length}</span>`;
                  }
                  if (notificationAlerts.length > 0) {
                    alertHtml += `<span style="background: #1976d2; color: white; padding: 2px 6px; border-radius: 10px; font-size: 0.7rem; margin-right: 2px;">${notificationAlerts.length}</span>`;
                  }
                  return alertHtml;
                })()}
              </div>
              <button 
                onclick="window.openWellDashboard && window.openWellDashboard('${wellPopup.id}')"
                style="
                  width: 100%;
                  background: #1976d2;
                  color: white;
                  border: none;
                  padding: 8px 16px;
                  border-radius: 8px;
                  font-size: 0.85rem;
                  font-weight: 600;
                  cursor: pointer;
                  font-family: 'Roboto', sans-serif;
                "
                onmouseover="this.style.backgroundColor='#1565c0'"
                onmouseout="this.style.backgroundColor='#1976d2'"
              >
                View Dashboard
              </button>
            </div>
          `);
          
          popup.openOn(map);
        }
      }, 300); // Increased delay to ensure animation is complete
      
      return () => clearTimeout(timer);
    }
  }, [wellPopup, animationInProgress]);

  const handleMarkerMouseOver = (well) => {
    setHoveredWell(well);
  };

  const handleMarkerMouseOut = () => {
    setHoveredWell(null);
  };

  return (
    <Box
      sx={{
        flex: 1,
        position: 'relative',
        backgroundColor: 'var(--bg-primary)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      <MapContainer
        ref={mapRef}
        center={defaultCenter}
        zoom={defaultZoom}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        attributionControl={true}
      >
        {/* Satellite imagery base layer */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
        />

        {/* Terrain contours overlay */}
        <TileLayer
          url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
          attribution='Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
          opacity={0.3}
        />

        {/* Well Markers */}
        {wells.map((well) => {
          const hasMajorAlert = (well.alerts || []).some(a => a.severityLevel === 'MAJOR');
          const isSelected = selectedWell?.id === well.id;
          const color = getWellMarkerColor(well);
          const size = isSelected ? getWellMarkerSize(well) + 6 : getWellMarkerSize(well);
          const icon = createWellIcon(size, color, hasMajorAlert, isSelected);

          return (
            <Marker
              key={well.id}
              position={well.location ? [well.location.lat, well.location.lng] : well.coordinates}
              icon={icon}
              eventHandlers={{
                click: () => handleMarkerClick(well),
                mouseover: () => handleMarkerMouseOver(well),
                mouseout: handleMarkerMouseOut
              }}
            >
              {/* Popup is handled manually via useEffect */}
            </Marker>
          );
        })}

        {/* Major alert rings */}
        {wells
          .filter(well => (well.alerts || []).some(a => a.severityLevel === 'MAJOR'))
          .map((well) => (
            <Circle
              key={`ring-${well.id}`}
              center={well.location ? [well.location.lat, well.location.lng] : well.coordinates}
              radius={1000}
              pathOptions={{
                color: 'var(--alert-critical)',
                fillColor: 'var(--alert-critical)',
                fillOpacity: 0.1,
                weight: 2
              }}
            />
          ))}

        {/* Map Controller */}
        <MapController 
          selectedWell={selectedWell} 
          sidebarCollapsed={sidebarCollapsed}
          onAnimationComplete={handleAnimationComplete}
        />
      </MapContainer>

      {/* Animation Loading Indicator */}
      {animationInProgress && (
        <Box className="map-loading-overlay">
          <Box className="map-loading-spinner" />
          <Typography variant="body2">
            Navigating to well...
          </Typography>
        </Box>
      )}



      {/* Hover Tooltip */}
      {hoveredWell && (
        <Box
          sx={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            padding: '12px',
            zIndex: 1000,
            maxWidth: 300,
            boxShadow: '0 4px 12px var(--shadow)'
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {hoveredWell.id}
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
            {hoveredWell.volveData ? 'North Sea, Norway' : `${hoveredWell.metadata.province || 'Unknown'}, ${hoveredWell.metadata.country || 'Unknown'}`}
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Depth: {(hoveredWell.metadata.currentDepth || 0).toLocaleString()} ft MD
          </Typography>
          {(hoveredWell.alerts || []).length > 0 && (
            <Typography variant="body2" sx={{ color: 'var(--alert-warning)' }}>
              {(hoveredWell.alerts || []).length} active alert{(hoveredWell.alerts || []).length > 1 ? 's' : ''}
            </Typography>
          )}
        </Box>
      )}

      {/* Map Legend */}
      <Box
        sx={{
          position: 'absolute',
          bottom: '20px',
          right: '20px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          padding: '16px',
          zIndex: 1000,
          minWidth: 200
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Alert Status
        </Typography>
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'var(--alert-critical)',
                borderRadius: '50%',
                border: '1px solid white'
              }}
            />
            <Typography variant="body2">Major Alerts (Equipment, Lost Circulation, Stuck Pipe)</Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'var(--alert-warning)',
                borderRadius: '50%',
                border: '1px solid white'
              }}
            />
            <Typography variant="body2">Warnings (Kick, Instability, Deviation)</Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'var(--alert-info)',
                borderRadius: '50%',
                border: '1px solid white'
              }}
            />
            <Typography variant="body2">Notifications (NPT)</Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'var(--alert-success)',
                borderRadius: '50%',
                border: '1px solid white'
              }}
            />
            <Typography variant="body2">Normal Operations</Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default MapCanvas;
