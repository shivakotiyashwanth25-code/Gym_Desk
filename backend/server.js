const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const memberRoutes = require('./routes/memberRoutes');
const planRoutes = require('./routes/planRoutes');
const membershipRoutes = require('./routes/membershipRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

// Normalize origins (remove trailing slash) for reliable CORS matching
const normalizeOrigin = (origin) => String(origin || '').trim().replace(/\/+$/, '');

const allowedOrigins = [
  ...(process.env.CLIENT_URL || 'http://localhost:5173').split(','),
  process.env.RENDER_EXTERNAL_URL || '',
]
  .map(normalizeOrigin)
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / Postman (no Origin header) and allowed origins
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'GymDesk API is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/memberships', membershipRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Ensure unknown /api routes always return a JSON 404 (never index.html)
app.use('/api', notFound);

// Serve production React build from frontend/dist when enabled on Render / production
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');
const shouldServeUI =
  process.env.SERVE_UI === 'true' ||
  (process.env.NODE_ENV === 'production' && process.env.SERVE_UI !== 'false');

if (shouldServeUI && fs.existsSync(frontendIndexPath)) {
  app.use(express.static(frontendDistPath));

  // React Router SPA fallback so refreshing nested routes serves index.html
  app.get('*', (req, res) => {
    res.sendFile(frontendIndexPath);
  });
}

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`GymDesk server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
