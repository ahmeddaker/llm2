import React, { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import { sampleWells, getAlertStats } from './data/sampleData';
import Sidebar from './components/Sidebar';
import MapCanvas from './components/MapCanvas';
import WellDashboard from './components/WellDashboard';
import VolveWellDashboard from './components/VolveWellDashboard';
import Header from './components/Header';
import VolveDataLoader from './data/volveDataLoader';
import './App.css';

// Create dark theme for Material-UI
const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#00aaff',
    },
    secondary: {
      main: '#ffaa00',
    },
    background: {
      default: '#0f1c2c',
      paper: '#1a2942',
    },
    text: {
      primary: '#ffffff',
      secondary: '#b0c4de',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 600,
    },
    h2: {
      fontWeight: 600,
    },
    h3: {
      fontWeight: 600,
    },
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
});

function App() {
  const [wells, setWells] = useState(sampleWells);
  const [selectedWell, setSelectedWell] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [alertStats, setAlertStats] = useState(getAlertStats());
  const [dataLoader] = useState(new VolveDataLoader());
  const [isVolveWell, setIsVolveWell] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);

  // Load Volve data on component mount
  useEffect(() => {
    const loadVolveData = async () => {
      try {
        console.log('Loading Volve data...');
        const volveWells = await dataLoader.loadVolveData();
        console.log('Loaded Volve wells:', volveWells?.length || 0);
        console.log('Volve wells structure:', volveWells);
        
        if (volveWells && volveWells.length > 0) {
          console.log('First well structure:', volveWells[0]);
          console.log('First well daily reports:', volveWells[0]?.volveData?.dailyReports?.length || 0);
          console.log('First well alerts:', volveWells[0]?.alerts?.length || 0);
          setWells(prevWells => {
            const combinedWells = [...prevWells, ...volveWells];
            console.log('Total wells after combining:', combinedWells.length);
            return combinedWells;
          });
        } else {
          console.warn('No Volve wells loaded, using only sample wells');
        }
      } catch (error) {
        console.error('Error loading Volve data:', error);
        console.error('Error details:', error.message, error.stack);
      }
    };

    loadVolveData();
  }, [dataLoader]);

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Update telemetry data randomly (only for non-Volve wells)
      setWells(prevWells => 
        prevWells.map(well => {
          // Skip Volve wells for real-time updates
          if (well.volveData) return well;
          
          if (Math.random() > 0.7) { // 30% chance to update
            const updatedTelemetry = {
              ...well.telemetry,
              rop: well.telemetry.rop + (Math.random() - 0.5) * 5,
              wob: well.telemetry.wob + (Math.random() - 0.5) * 1000,
              torque: well.telemetry.torque + (Math.random() - 0.5) * 100,
              pressure: well.telemetry.pressure + (Math.random() - 0.5) * 50,
              gasReading: well.telemetry.gasReading + (Math.random() - 0.5) * 10,
              lastUpdate: new Date()
            };
            
            return {
              ...well,
              telemetry: updatedTelemetry
            };
          }
          return well;
        })
      );
      
      // Update alert statistics
      setAlertStats(getAlertStats());
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  // Filter wells based on search and status
  const filteredWells = wells.filter(well => {
    // Handle search for both Saudi and Volve wells
    let matchesSearch = well.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       well.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Add province search for Saudi wells
    if (well.metadata.province) {
      matchesSearch = matchesSearch || well.metadata.province.toLowerCase().includes(searchTerm.toLowerCase());
    }
    
    // Add North Sea search for Volve wells
    if (well.volveData) {
      matchesSearch = matchesSearch || 'north sea'.includes(searchTerm.toLowerCase()) ||
                     'norway'.includes(searchTerm.toLowerCase()) ||
                     'volve'.includes(searchTerm.toLowerCase());
    }
    
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'critical' && well.alerts.some(a => a.severity === 'CRITICAL')) ||
      (filterStatus === 'warning' && well.alerts.some(a => a.severity === 'WARNING') && !well.alerts.some(a => a.severity === 'CRITICAL')) ||
      (filterStatus === 'info' && well.alerts.some(a => a.severity === 'INFO') && !well.alerts.some(a => a.severity === 'CRITICAL' || a.severity === 'WARNING')) ||
      (filterStatus === 'normal' && well.alerts.length === 0);
    
    return matchesSearch && matchesStatus;
  });



  const handleWellSelect = (well) => {
    // Only set selected well for map zooming, don't open dashboard
    setSelectedWell(well);
  };

  const handleOpenDashboard = (well) => {
    // Open the dashboard modal
    setSelectedWell(well);
    setIsVolveWell(!!well.volveData);
    setDashboardOpen(true);
  };

  const handleSidebarToggle = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const handleAlertAcknowledge = (wellId, alertId) => {
    setWells(prevWells =>
      prevWells.map(well =>
        well.id === wellId
          ? {
              ...well,
              alerts: well.alerts.map(alert =>
                alert.id === alertId
                  ? { ...alert, status: 'ACKNOWLEDGED' }
                  : alert
              )
            }
          : well
      )
    );
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box className="app-container">
        <Header 
          alertStats={alertStats}
          onSidebarToggle={handleSidebarToggle}
          sidebarCollapsed={sidebarCollapsed}
        />
        
        <Box className="main-content" sx={{ display: 'flex', flex: 1 }}>
          <Sidebar
            wells={filteredWells}
            selectedWell={selectedWell}
            onWellSelect={handleWellSelect}
            collapsed={sidebarCollapsed}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            filterStatus={filterStatus}
            onFilterChange={setFilterStatus}
            alertStats={alertStats}
            onSidebarToggle={handleSidebarToggle}
          />
          
          <MapCanvas
            wells={filteredWells}
            selectedWell={selectedWell}
            onWellSelect={handleWellSelect}
            sidebarCollapsed={sidebarCollapsed}
            onOpenDashboard={handleOpenDashboard}
          />
        </Box>

        {selectedWell && dashboardOpen && (
          isVolveWell ? (
            <VolveWellDashboard
              well={selectedWell}
              onClose={() => {
                setSelectedWell(null);
                setIsVolveWell(false);
                setDashboardOpen(false);
              }}
              onAlertAcknowledge={handleAlertAcknowledge}
            />
          ) : (
            <WellDashboard
              well={selectedWell}
              onClose={() => {
                setSelectedWell(null);
                setDashboardOpen(false);
              }}
              onAlertAcknowledge={handleAlertAcknowledge}
            />
          )
        )}
      </Box>
    </ThemeProvider>
  );
}

export default App;
