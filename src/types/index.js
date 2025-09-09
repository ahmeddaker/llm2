// Data Types for RigSense 42

export const AlertTypes = {
  LOST_CIRCULATION: 'LOST_CIRCULATION',
  STUCK_PIPE: 'STUCK_PIPE',
  INSTABILITY: 'INSTABILITY',
  DEVIATION: 'DEVIATION',
  KICK: 'KICK',
  EQUIPMENT: 'EQUIPMENT',
  NPT: 'NPT'
};

export const AlertSeverity = {
  CRITICAL: 'CRITICAL',
  WARNING: 'WARNING',
  INFO: 'INFO'
};

export const AlertStatus = {
  OPEN: 'OPEN',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  RESOLVED: 'RESOLVED'
};

export const WellStatus = {
  ACTIVE_DRILLING: 'ACTIVE_DRILLING',
  COMPLETED: 'COMPLETED',
  SUSPENDED: 'SUSPENDED',
  ABANDONED: 'ABANDONED'
};

export class WellData {
  constructor(data) {
    this.id = data.id;
    this.coordinates = data.coordinates;
    this.metadata = data.metadata;
    this.alerts = data.alerts || [];
    this.telemetry = data.telemetry;
    this.llmAnalysis = data.llmAnalysis;
    this.dashboard = data.dashboard;
  }

  get statusColor() {
    const majorAlerts = this.alerts.filter(a => a.severityLevel === 'MAJOR');
    const warningAlerts = this.alerts.filter(a => a.severityLevel === 'WARNING');
    const notificationAlerts = this.alerts.filter(a => a.severityLevel === 'NOTIFICATION');
    
    if (majorAlerts.length > 0) return 'var(--alert-critical)';
    if (warningAlerts.length > 0) return 'var(--alert-warning)';
    if (notificationAlerts.length > 0) return 'var(--alert-info)';
    return 'var(--alert-success)';
  }

  get statusIcon() {
    const majorAlerts = this.alerts.filter(a => a.severityLevel === 'MAJOR');
    const warningAlerts = this.alerts.filter(a => a.severityLevel === 'WARNING');
    const notificationAlerts = this.alerts.filter(a => a.severityLevel === 'NOTIFICATION');
    
    if (majorAlerts.length > 0) return '🔴';
    if (warningAlerts.length > 0) return '🟡';
    if (notificationAlerts.length > 0) return '🔵';
    return '🟢';
  }

  get alertCounts() {
    const majorAlerts = this.alerts.filter(a => a.severityLevel === 'MAJOR');
    const warningAlerts = this.alerts.filter(a => a.severityLevel === 'WARNING');
    const notificationAlerts = this.alerts.filter(a => a.severityLevel === 'NOTIFICATION');
    
    return {
      major: majorAlerts.length,
      warning: warningAlerts.length,
      notification: notificationAlerts.length,
      total: this.alerts.length
    };
  }

  get markerSize() {
    const totalAlerts = this.alerts.length;
    if (totalAlerts === 0) return 10;
    if (totalAlerts <= 2) return 15;
    if (totalAlerts <= 5) return 20;
    return 25;
  }
}

export class Alert {
  constructor(data) {
    this.id = data.id;
    this.type = data.type;
    this.severity = data.severity;
    this.timestamp = new Date(data.timestamp);
    this.depth = data.depth;
    this.description = data.description;
    this.aiSummary = data.aiSummary;
    this.status = data.status || AlertStatus.OPEN;
    this.mitigationActions = data.mitigationActions || [];
  }

  get icon() {
    const icons = {
      [AlertTypes.LOST_CIRCULATION]: '💧',
      [AlertTypes.STUCK_PIPE]: '🔗',
      [AlertTypes.INSTABILITY]: '⚠️',
      [AlertTypes.DEVIATION]: '↗️',
      [AlertTypes.KICK]: '💨',
      [AlertTypes.EQUIPMENT]: '🔧',
      [AlertTypes.NPT]: '⏰'
    };
    return icons[this.type] || '⚠️';
  }

  get color() {
    // Color coding based on alert type for better visual distinction
    const typeColors = {
      [AlertTypes.LOST_CIRCULATION]: 'var(--alert-critical)', // Red - Major
      [AlertTypes.STUCK_PIPE]: 'var(--alert-critical)', // Red - Major
      [AlertTypes.EQUIPMENT]: 'var(--alert-critical)', // Red - Major
      [AlertTypes.KICK]: 'var(--alert-warning)', // Yellow - Warning
      [AlertTypes.INSTABILITY]: 'var(--alert-warning)', // Yellow - Warning
      [AlertTypes.DEVIATION]: 'var(--alert-warning)', // Yellow - Warning
      [AlertTypes.NPT]: 'var(--alert-info)' // Blue - Notification
    };
    
    // Fallback to severity-based colors if type not found
    const severityColors = {
      [AlertSeverity.CRITICAL]: 'var(--alert-critical)',
      [AlertSeverity.WARNING]: 'var(--alert-warning)',
      [AlertSeverity.INFO]: 'var(--alert-info)'
    };
    
    return typeColors[this.type] || severityColors[this.severity] || 'var(--alert-success)';
  }

  get severityLevel() {
    // Determine severity level based on alert type
    const majorAlerts = [AlertTypes.LOST_CIRCULATION, AlertTypes.STUCK_PIPE, AlertTypes.EQUIPMENT];
    const warningAlerts = [AlertTypes.KICK, AlertTypes.INSTABILITY, AlertTypes.DEVIATION];
    const notificationAlerts = [AlertTypes.NPT];
    
    if (majorAlerts.includes(this.type)) return 'MAJOR';
    if (warningAlerts.includes(this.type)) return 'WARNING';
    if (notificationAlerts.includes(this.type)) return 'NOTIFICATION';
    return 'NORMAL';
  }

  get timeAgo() {
    const now = new Date();
    const diffMs = now - this.timestamp;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  }
}

export class TelemetryData {
  constructor(data) {
    this.rop = data.rop || 0;
    this.wob = data.wob || 0;
    this.torque = data.torque || 0;
    this.pressure = data.pressure || 0;
    this.flowRate = data.flowRate || 0;
    this.gasReading = data.gasReading || 0;
    this.pitVolume = data.pitVolume || 0;
    this.temperature = data.temperature || 0;
    this.lastUpdate = new Date(data.lastUpdate || Date.now());
  }
}

export class LLMAnalysis {
  constructor(data) {
    this.summary = data.summary || '';
    this.riskScore = data.riskScore || 0;
    this.predictions = data.predictions || [];
    this.recommendations = data.recommendations || [];
    this.confidence = data.confidence || 0;
  }
}

export class DashboardData {
  constructor(data) {
    this.timeline = data.timeline || [];
    this.sensors = data.sensors || {};
    this.schematics = data.schematics || {};
    this.kpis = data.kpis || {};
  }
}

export class TimelineEvent {
  constructor(data) {
    this.id = data.id;
    this.timestamp = new Date(data.timestamp);
    this.type = data.type;
    this.description = data.description;
    this.severity = data.severity;
    this.depth = data.depth;
    this.user = data.user;
  }
}

export class Prediction {
  constructor(data) {
    this.timeframe = data.timeframe; // '12h', '24h', '48h'
    this.probability = data.probability;
    this.eventType = data.eventType;
    this.confidence = data.confidence;
    this.mitigation = data.mitigation;
  }
}

export class Action {
  constructor(data) {
    this.id = data.id;
    this.description = data.description;
    this.priority = data.priority;
    this.assignedTo = data.assignedTo;
    this.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    this.status = data.status || 'PENDING';
  }
}
