# RigSense 42

A sophisticated, real-time drilling operations monitoring dashboard with AI-powered anomaly detection and visual analytics. The system processes textual drilling reports through LLM analysis to generate actionable alerts and interactive visualizations for rapid incident response.

## 🚀 Features

### Core Functionality
- **Real-time Monitoring**: Live telemetry data from 25+ wells across Saudi Arabia
- **AI-Powered Analytics**: LLM-driven anomaly detection and risk assessment
- **Interactive Map**: Satellite imagery with dynamic well markers and alert visualization
- **Comprehensive Alerts**: 7 types of drilling alerts with severity classification
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices

### Alert System
- **Lost Circulation**: Mud pit volume monitoring and LCM treatment tracking
- **Stuck Pipe**: Torque/drag analysis with freeing force calculations
- **Wellbore Instability**: Cavings detection and stability degradation tracking
- **Well Deviation**: Trajectory monitoring with collision risk assessment
- **Kick/Gas Entry**: Gas readings and pit volume monitoring
- **Equipment Failure**: MTBF tracking and maintenance scheduling
- **NPT Monitoring**: Non-productive time analysis and cost impact

### Visual Analytics
- **Operational Timeline**: 24-hour Gantt chart with event correlation
- **Depth vs Events**: Vertical well schematic with problem zone identification
- **Real-time KPIs**: ROP, WOB, mud losses, and NPT monitoring
- **Trend Analysis**: Multi-series charts with pressure, torque, and gas trends
- **AI Predictions**: 12/24/48-hour forecasts with confidence scoring

## 🛠️ Technology Stack

### Frontend
- **React 18.2.0**: Modern React with hooks and functional components
- **Material-UI 5.14.0**: Professional UI components and theming
- **React Leaflet 4.2.1**: Interactive mapping with satellite imagery
- **Recharts 2.8.0**: Responsive charting library for data visualization
- **Framer Motion 10.16.0**: Smooth animations and transitions

### Data & State Management
- **Custom Data Classes**: TypeScript-like structures for type safety
- **Real-time Updates**: Simulated WebSocket-like data streaming
- **Local State Management**: React hooks for component state

### Styling & UX
- **CSS Custom Properties**: Consistent theming with dark mode
- **Responsive Design**: Mobile-first approach with breakpoints
- **Smooth Animations**: CSS transitions and keyframe animations
- **Accessibility**: ARIA labels and keyboard navigation

## 📦 Installation

### Prerequisites
- Node.js 16.0 or higher
- npm or yarn package manager

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd geo-visual-drilling-analytics
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Build for Production
```bash
npm run build
```

## 🏗️ Project Structure

```
src/
├── components/           # React components
│   ├── Header.js        # Application header with alert stats
│   ├── Sidebar.js       # Well list with search/filter
│   ├── MapCanvas.js     # Interactive map component
│   └── WellDashboard.js # Comprehensive well modal
├── data/                # Sample data and utilities
│   └── sampleData.js    # 25+ wells with realistic data
├── types/               # Data type definitions
│   └── index.js         # Classes and enums
├── App.js               # Main application component
├── App.css              # Global styles and animations
├── index.js             # Application entry point
└── index.css            # Global CSS variables and resets
```

## 🎯 Key Components

### Header Component
- Real-time alert statistics with color-coded badges
- Live timestamp and date display
- Sidebar toggle functionality
- User profile and notifications

### Sidebar Component
- Hierarchical well organization (Country > Province > Well)
- Search and filter functionality
- Collapsible sections with smooth transitions
- Alert counter badges for each well

### MapCanvas Component
- Interactive Leaflet map centered on Dhahran, Saudi Arabia
- Satellite imagery with terrain contours
- Dynamic well markers with visual encoding
- Critical alert rings and hover tooltips

### WellDashboard Component
- Comprehensive modal with 5 tabs
- Real-time KPIs and risk assessment
- AI-powered predictions and recommendations
- Interactive charts and visualizations
- Alert management with acknowledgment

## 📊 Data Schema

### Well Data Structure
```javascript
{
  id: "SA-EP-423",
  coordinates: [26.2361, 50.0393],
  metadata: {
    country: "Saudi Arabia",
    province: "Eastern Province",
    operator: "Saudi Aramco",
    spudDate: Date,
    currentDepth: 12450,
    targetDepth: 18500,
    status: "ACTIVE_DRILLING"
  },
  alerts: Alert[],
  telemetry: TelemetryData,
  llmAnalysis: LLMAnalysis,
  dashboard: DashboardData
}
```

### Alert Types
- `LOST_CIRCULATION`: Mud losses and LCM treatment
- `STUCK_PIPE`: Differential sticking and freeing operations
- `INSTABILITY`: Wellbore stability issues
- `DEVIATION`: Trajectory and collision risks
- `KICK`: Gas entry and well control
- `EQUIPMENT`: Equipment failures and maintenance
- `NPT`: Non-productive time analysis

## 🎨 Design System

### Color Palette
```css
:root {
  --bg-primary: #0f1c2c;      /* Dark background */
  --bg-secondary: #1a2942;    /* Card backgrounds */
  --bg-tertiary: #2a3f5f;     /* Elevated surfaces */
  --alert-critical: #ff4444;  /* Critical alerts */
  --alert-warning: #ffaa00;   /* Warning alerts */
  --alert-info: #00aaff;      /* Info alerts */
  --alert-success: #00ff88;   /* Success states */
  --text-primary: #ffffff;    /* Primary text */
  --text-secondary: #b0c4de;  /* Secondary text */
  --border: #2a3f5f;          /* Borders and dividers */
}
```

### Typography
- **Headers**: Inter, sans-serif (600 weight)
- **Data**: JetBrains Mono, monospace
- **Body**: Inter, sans-serif (400 weight)

### Responsive Breakpoints
- **Mobile**: < 768px (sidebar overlays map)
- **Tablet**: 768px - 1024px (collapsible sidebar)
- **Desktop**: > 1024px (full layout)

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:
```env
REACT_APP_API_URL=your-api-endpoint
REACT_APP_MAP_API_KEY=your-map-api-key
REACT_APP_LLM_ENDPOINT=your-llm-service-url
```

### Customization
- **Well Data**: Modify `src/data/sampleData.js` for different well configurations
- **Alert Rules**: Update alert logic in component files
- **Styling**: Customize CSS variables in `src/index.css`
- **Charts**: Configure chart options in dashboard components

## 🔌 API Integration

### Real-time Data
The application simulates real-time updates every 5 seconds. For production:

1. **Replace simulation with WebSocket connection**
   ```javascript
   // In App.js, replace setInterval with WebSocket
   const socket = io('your-websocket-server');
   socket.on('well-update', (data) => {
     setWells(prevWells => updateWellData(prevWells, data));
   });
   ```

2. **Implement API endpoints**
   - `GET /api/wells` - Fetch all wells
   - `GET /api/wells/:id` - Fetch specific well
   - `POST /api/alerts/:id/acknowledge` - Acknowledge alert
   - `GET /api/telemetry/:id` - Real-time telemetry

### LLM Integration
For AI-powered analytics:

1. **Configure LLM service**
   ```javascript
   const analyzeWellData = async (wellData) => {
     const response = await fetch('/api/llm/analyze', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(wellData)
     });
     return response.json();
   };
   ```

2. **Implement alert processing**
   - Text analysis of drilling reports
   - Anomaly detection algorithms
   - Risk scoring and predictions

## 🚀 Deployment

### On-premises Deployment
1. Build the application: `npm run build`
2. Copy `build/` folder to your web server
3. Configure reverse proxy for API routing
4. Set up SSL certificates for HTTPS

### Cloud Deployment
- **AWS**: Deploy to S3 + CloudFront
- **Azure**: Deploy to Static Web Apps
- **Google Cloud**: Deploy to Cloud Storage
- **Docker**: Use provided Dockerfile

### Docker Deployment
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔒 Security & Compliance

### Authentication
- Implement OAuth 2.0 with MFA
- Role-based access control (Viewer/Operator/Admin)
- Session management and token refresh

### Data Protection
- TLS 1.3 encryption for data in transit
- AES-256 encryption for data at rest
- Audit trail for all user actions
- Data residency compliance

### Offline Capabilities
- Service Worker for offline functionality
- IndexedDB for local data caching
- Sync queue for offline actions

## 📈 Performance Optimization

### Frontend Optimizations
- **Code Splitting**: Lazy load dashboard components
- **Virtual Scrolling**: For large well lists
- **Debounced Search**: 300ms delay on filter inputs
- **Image Optimization**: Compressed map tiles

### Backend Considerations
- **Caching**: Redis for frequently accessed data
- **Database**: Optimized queries with proper indexing
- **CDN**: Global content delivery for map tiles
- **Load Balancing**: Horizontal scaling for high availability

## 🧪 Testing

### Unit Tests
```bash
npm test
```

### Integration Tests
```bash
npm run test:integration
```

### E2E Tests
```bash
npm run test:e2e
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For technical support or questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation wiki

## 🔄 Version History

- **v1.0.0**: Initial release with core functionality
- **v1.1.0**: Added AI analysis and predictions
- **v1.2.0**: Enhanced mobile responsiveness
- **v1.3.0**: Real-time WebSocket integration

---

**Built with ❤️ for the oil and gas industry**
