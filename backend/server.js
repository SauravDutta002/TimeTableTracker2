const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const { router: dataRoutes, requireSession } = require('./routes/data');
const { initWorker } = require('./cuims/captcha');
const push = require('./push');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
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

// Start server
async function start() {
  // Pre-initialize the Tesseract worker so the first login is faster
  console.log('[Server] Pre-loading Tesseract OCR worker...');
  await initWorker();

  app.listen(PORT, () => {
    console.log(`[Server] CUIMS API running on http://localhost:${PORT}`);
    // Off by default: the portal is only contacted when someone taps Update.
    // Turning this on keeps a portal session open, which blanks the website's menu.
    // To use it, also set BACKGROUND_ALERTS in frontend/src/config.js.
    if (process.env.BACKGROUND_CHECKS === 'on') push.start();
  });
}

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
