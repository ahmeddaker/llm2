import { 
  WellData, 
  Alert, 
  TelemetryData, 
  LLMAnalysis, 
  DashboardData, 
  TimelineEvent,
  AlertTypes, 
  AlertSeverity, 
  AlertStatus, 
  WellStatus 
} from '../types';

// Sample data for 25 wells across Saudi Arabia
export const sampleWells = [
  // Critical Alert Wells
  new WellData({
    id: 'SA-EP-423',
    coordinates: [26.2361, 50.0393], // Dhahran
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-01-15'),
      currentDepth: 12450,
      targetDepth: 18500,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [
      new Alert({
        id: 'alert-1',
        type: AlertTypes.STUCK_PIPE,
        severity: AlertSeverity.CRITICAL,
        timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        depth: 12450,
        description: 'Pipe stuck at 12,450 ft MD - differential sticking suspected',
        aiSummary: 'High probability of differential sticking due to overbalance conditions. Recommend immediate reduction in mud weight and application of freeing force.',
        status: AlertStatus.OPEN,
        mitigationActions: [
          { id: 'action-1', description: 'Reduce mud weight by 0.5 ppg', priority: 'HIGH', assignedTo: 'Drilling Supervisor', status: 'IN_PROGRESS' },
          { id: 'action-2', description: 'Apply 50,000 lbs overpull', priority: 'HIGH', assignedTo: 'Rig Crew', status: 'PENDING' }
        ]
      }),
      new Alert({
        id: 'alert-2',
        type: AlertTypes.LOST_CIRCULATION,
        severity: AlertSeverity.WARNING,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        depth: 12300,
        description: 'Mud losses detected - 15 bbl/hr loss rate',
        aiSummary: 'Formation fracture gradient exceeded. LCM treatment recommended.',
        status: AlertStatus.ACKNOWLEDGED
      })
    ],
    telemetry: new TelemetryData({
      rop: 0, // Stuck pipe
      wob: 45000,
      torque: 2800,
      pressure: 3200,
      flowRate: 800,
      gasReading: 150,
      pitVolume: 850,
      temperature: 185,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Critical stuck pipe situation with differential sticking mechanism. Immediate action required to prevent further complications.',
      riskScore: 85,
      predictions: [
        { timeframe: '12h', probability: 0.8, eventType: 'Pipe Free', confidence: 0.7, mitigation: 'Mud weight reduction and overpull' },
        { timeframe: '24h', probability: 0.6, eventType: 'Well Control Issue', confidence: 0.5, mitigation: 'Monitor gas readings closely' }
      ],
      recommendations: [
        'Reduce mud weight immediately by 0.5 ppg',
        'Apply controlled overpull up to 50,000 lbs',
        'Monitor gas readings for signs of kick',
        'Prepare LCM treatment for lost circulation'
      ],
      confidence: 0.75
    }),
    dashboard: new DashboardData({
      timeline: [
        new TimelineEvent({
          id: 'event-1',
          timestamp: new Date(Date.now() - 30 * 60 * 1000),
          type: 'STUCK_PIPE',
          description: 'Pipe stuck at 12,450 ft MD',
          severity: AlertSeverity.CRITICAL,
          depth: 12450,
          user: 'Drilling Supervisor'
        }),
        new TimelineEvent({
          id: 'event-2',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          type: 'LOST_CIRCULATION',
          description: 'Mud losses detected',
          severity: AlertSeverity.WARNING,
          depth: 12300,
          user: 'Mud Logger'
        })
      ],
      kpis: {
        rop: { current: 0, average: 45, unit: 'ft/hr' },
        wob: { current: 45000, optimal: 40000, unit: 'lbs' },
        mudLosses: { rate: 15, cumulative: 120, unit: 'bbl/hr' },
        npt: { current: 30, total: 8, unit: 'minutes' }
      }
    })
  }),

  new WellData({
    id: 'SA-EP-567',
    coordinates: [26.4567, 50.1234], // Near Dhahran
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-02-01'),
      currentDepth: 8900,
      targetDepth: 15000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [
      new Alert({
        id: 'alert-3',
        type: AlertTypes.KICK,
        severity: AlertSeverity.CRITICAL,
        timestamp: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
        depth: 8900,
        description: 'Gas kick detected - pit gain of 8 bbl, gas readings 1200 units',
        aiSummary: 'Formation pressure exceeds mud weight. Immediate well control procedures required.',
        status: AlertStatus.OPEN
      })
    ],
    telemetry: new TelemetryData({
      rop: 0,
      wob: 0,
      torque: 0,
      pressure: 2800,
      flowRate: 0,
      gasReading: 1200,
      pitVolume: 920,
      temperature: 165,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Critical well control situation with gas kick. Formation pressure significantly higher than anticipated.',
      riskScore: 95,
      predictions: [
        { timeframe: '12h', probability: 0.9, eventType: 'Well Control', confidence: 0.8, mitigation: 'Immediate kill procedures' }
      ],
      recommendations: [
        'Activate well control procedures immediately',
        'Prepare kill sheet with current conditions',
        'Monitor pit volumes continuously',
        'Alert emergency response team'
      ],
      confidence: 0.9
    }),
    dashboard: new DashboardData({
      kpis: {
        rop: { current: 0, average: 52, unit: 'ft/hr' },
        wob: { current: 0, optimal: 38000, unit: 'lbs' },
        mudLosses: { rate: 0, cumulative: 0, unit: 'bbl/hr' },
        npt: { current: 15, total: 12, unit: 'minutes' }
      }
    })
  }),

  // Warning Alert Wells
  new WellData({
    id: 'SA-EP-789',
    coordinates: [26.1234, 50.5678],
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-01-20'),
      currentDepth: 15600,
      targetDepth: 20000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [
      new Alert({
        id: 'alert-4',
        type: AlertTypes.INSTABILITY,
        severity: AlertSeverity.WARNING,
        timestamp: new Date(Date.now() - 45 * 60 * 1000),
        depth: 15600,
        description: 'Wellbore instability - cavings detected, pack-off events',
        aiSummary: 'Shale instability in Nahr Umr formation. Mud weight increase recommended.',
        status: AlertStatus.ACKNOWLEDGED
      }),
      new Alert({
        id: 'alert-5',
        type: AlertTypes.DEVIATION,
        severity: AlertSeverity.WARNING,
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000),
        depth: 15400,
        description: 'Well deviation 4.2° from plan at 15,400 ft',
        aiSummary: 'Trajectory correction required. Current path may lead to collision risk.',
        status: AlertStatus.OPEN
      })
    ],
    telemetry: new TelemetryData({
      rop: 28,
      wob: 42000,
      torque: 3200,
      pressure: 3800,
      flowRate: 850,
      gasReading: 85,
      pitVolume: 880,
      temperature: 195,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Multiple stability issues affecting drilling efficiency. Trajectory correction and mud weight optimization required.',
      riskScore: 65,
      recommendations: [
        'Increase mud weight by 0.3 ppg for stability',
        'Plan trajectory correction run',
        'Monitor cavings volume',
        'Review BHA configuration'
      ],
      confidence: 0.7
    })
  }),

  new WellData({
    id: 'SA-EP-901',
    coordinates: [26.7890, 50.2345],
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-02-10'),
      currentDepth: 6700,
      targetDepth: 12000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [
      new Alert({
        id: 'alert-6',
        type: AlertTypes.EQUIPMENT,
        severity: AlertSeverity.WARNING,
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
        depth: 6700,
        description: 'Top drive malfunction - reduced torque capacity',
        aiSummary: 'Equipment degradation affecting drilling performance. Maintenance required.',
        status: AlertStatus.ACKNOWLEDGED
      })
    ],
    telemetry: new TelemetryData({
      rop: 35,
      wob: 38000,
      torque: 2800,
      pressure: 2200,
      flowRate: 750,
      gasReading: 45,
      pitVolume: 820,
      temperature: 145,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Equipment issues limiting drilling performance. Maintenance scheduling recommended.',
      riskScore: 45,
      recommendations: [
        'Schedule top drive maintenance',
        'Monitor torque trends',
        'Prepare backup equipment',
        'Optimize drilling parameters'
      ],
      confidence: 0.6
    })
  }),

  // Info Alert Wells
  new WellData({
    id: 'SA-EP-234',
    coordinates: [26.3456, 50.7890],
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-01-25'),
      currentDepth: 9800,
      targetDepth: 14000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [
      new Alert({
        id: 'alert-7',
        type: AlertTypes.NPT,
        severity: AlertSeverity.INFO,
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
        depth: 9800,
        description: 'NPT due to weather conditions - 3 hours downtime',
        aiSummary: 'Weather-related NPT within acceptable limits. No immediate action required.',
        status: AlertStatus.RESOLVED
      })
    ],
    telemetry: new TelemetryData({
      rop: 42,
      wob: 40000,
      torque: 3000,
      pressure: 2800,
      flowRate: 800,
      gasReading: 60,
      pitVolume: 850,
      temperature: 155,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Normal operations with minor weather-related delays. Performance within expected parameters.',
      riskScore: 15,
      recommendations: [
        'Monitor weather conditions',
        'Maintain current drilling parameters',
        'Prepare for potential weather delays'
      ],
      confidence: 0.8
    })
  }),

  // Normal Operations Wells (No Alerts)
  new WellData({
    id: 'SA-EP-456',
    coordinates: [26.5678, 50.0123],
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-02-05'),
      currentDepth: 11200,
      targetDepth: 16000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [],
    telemetry: new TelemetryData({
      rop: 48,
      wob: 42000,
      torque: 3100,
      pressure: 3200,
      flowRate: 850,
      gasReading: 55,
      pitVolume: 870,
      temperature: 175,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Excellent drilling performance with optimal parameters. All systems operating within specifications.',
      riskScore: 5,
      recommendations: [
        'Maintain current drilling parameters',
        'Continue monitoring for early warning signs',
        'Optimize ROP further if possible'
      ],
      confidence: 0.9
    })
  }),

  // Additional wells for variety
  new WellData({
    id: 'SA-EP-678',
    coordinates: [26.8901, 50.3456],
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-01-30'),
      currentDepth: 13400,
      targetDepth: 18000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [
      new Alert({
        id: 'alert-8',
        type: AlertTypes.LOST_CIRCULATION,
        severity: AlertSeverity.WARNING,
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
        depth: 13400,
        description: 'Moderate mud losses - 8 bbl/hr',
        aiSummary: 'Formation fracture in carbonate section. LCM treatment in progress.',
        status: AlertStatus.ACKNOWLEDGED
      })
    ],
    telemetry: new TelemetryData({
      rop: 38,
      wob: 41000,
      torque: 2900,
      pressure: 3400,
      flowRate: 820,
      gasReading: 70,
      pitVolume: 860,
      temperature: 185,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Moderate lost circulation being managed with LCM treatment. Drilling continuing with reduced flow rates.',
      riskScore: 35,
      recommendations: [
        'Continue LCM treatment',
        'Monitor losses rate',
        'Prepare additional LCM if needed',
        'Consider mud weight reduction'
      ],
      confidence: 0.7
    })
  }),

  // More wells with various states...
  new WellData({
    id: 'SA-EP-012',
    coordinates: [26.1234, 50.4567],
    metadata: {
      country: 'Saudi Arabia',
      province: 'Eastern Province',
      operator: 'Saudi Aramco',
      spudDate: new Date('2024-02-15'),
      currentDepth: 5600,
      targetDepth: 10000,
      status: WellStatus.ACTIVE_DRILLING
    },
    alerts: [],
    telemetry: new TelemetryData({
      rop: 55,
      wob: 35000,
      torque: 2500,
      pressure: 1800,
      flowRate: 750,
      gasReading: 40,
      pitVolume: 800,
      temperature: 125,
      lastUpdate: new Date()
    }),
    llmAnalysis: new LLMAnalysis({
      summary: 'Excellent drilling performance in shallow section. All parameters optimal.',
      riskScore: 3,
      recommendations: [
        'Maintain current performance',
        'Prepare for deeper section challenges',
        'Monitor for formation changes'
      ],
      confidence: 0.95
    })
  }),

  // Add more wells to reach 25 total...
  // Wells 9-25 with various configurations
  ...Array.from({ length: 17 }, (_, i) => {
    const wellId = `SA-EP-${String(i + 13).padStart(3, '0')}`;
    const hasAlerts = Math.random() > 0.6;
    const alertTypes = Object.values(AlertTypes);
    const alertSeverities = Object.values(AlertSeverity);
    
    return new WellData({
      id: wellId,
      coordinates: [
        26.0 + Math.random() * 1.0, // Random lat within Eastern Province
        50.0 + Math.random() * 1.0  // Random lon within Eastern Province
      ],
      metadata: {
        country: 'Saudi Arabia',
        province: 'Eastern Province',
        operator: 'Saudi Aramco',
        spudDate: new Date(2024, 0, 15 + Math.floor(Math.random() * 60)),
        currentDepth: 5000 + Math.random() * 15000,
        targetDepth: 10000 + Math.random() * 10000,
        status: WellStatus.ACTIVE_DRILLING
      },
      alerts: hasAlerts ? [
        new Alert({
          id: `alert-${i + 9}`,
          type: alertTypes[Math.floor(Math.random() * alertTypes.length)],
          severity: alertSeverities[Math.floor(Math.random() * alertSeverities.length)],
          timestamp: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000),
          depth: 5000 + Math.random() * 15000,
          description: `Sample alert description for ${wellId}`,
          aiSummary: `AI analysis summary for ${wellId} alert`,
          status: Math.random() > 0.5 ? AlertStatus.OPEN : AlertStatus.ACKNOWLEDGED
        })
      ] : [],
      telemetry: new TelemetryData({
        rop: 30 + Math.random() * 40,
        wob: 30000 + Math.random() * 20000,
        torque: 2000 + Math.random() * 2000,
        pressure: 1500 + Math.random() * 3000,
        flowRate: 600 + Math.random() * 400,
        gasReading: 20 + Math.random() * 200,
        pitVolume: 750 + Math.random() * 200,
        temperature: 100 + Math.random() * 150,
        lastUpdate: new Date()
      }),
      llmAnalysis: new LLMAnalysis({
        summary: `Operational summary for ${wellId}`,
        riskScore: Math.random() * 100,
        recommendations: [
          'Monitor drilling parameters',
          'Maintain safety protocols',
          'Optimize performance where possible'
        ],
        confidence: 0.5 + Math.random() * 0.4
      })
    });
  })
];

// Helper function to get wells by status
export const getWellsByStatus = (status) => {
  return sampleWells.filter(well => {
    const criticalAlerts = well.alerts.filter(a => a.severity === AlertSeverity.CRITICAL);
    const warningAlerts = well.alerts.filter(a => a.severity === AlertSeverity.WARNING);
    
    switch (status) {
      case 'critical':
        return criticalAlerts.length > 0;
      case 'warning':
        return warningAlerts.length > 0 && criticalAlerts.length === 0;
      case 'info':
        return well.alerts.length > 0 && warningAlerts.length === 0 && criticalAlerts.length === 0;
      case 'normal':
        return well.alerts.length === 0;
      default:
        return true;
    }
  });
};

// Helper function to get alert statistics
export const getAlertStats = () => {
  const stats = {
    total: 0,
    critical: 0,
    warning: 0,
    info: 0,
    byType: {}
  };

  sampleWells.forEach(well => {
    well.alerts.forEach(alert => {
      stats.total++;
      stats[alert.severity.toLowerCase()]++;
      stats.byType[alert.type] = (stats.byType[alert.type] || 0) + 1;
    });
  });

  return stats;
};
