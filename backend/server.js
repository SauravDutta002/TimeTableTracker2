const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const { router: dataRoutes, requireSession } = require('./routes/data');
const pushRoutes = require('./routes/push');
const push = require('./push');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/push', pushRoutes);
app.use('/api', authRoutes);
app.use('/api', requireSession(authRoutes.sessions), dataRoutes);

// Health check
app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', sessions: authRoutes.sessions.size });
});

// Root health check for Render/UptimeRobot
app.get('/health', (_, res) => {
  res.status(200).send('OK');
});

app.listen(PORT, () => {
  console.log(`[Server] CUIMS API running on http://localhost:${PORT}`);
  push.start();
});
