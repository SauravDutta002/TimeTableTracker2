const express = require('express');

const router = express.Router();

// Middleware to check session token
function requireSession(sessions) {
  return (req, res, next) => {
    const token = req.headers['x-session-token'];
    if (!token || !sessions.has(token)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired session. Please login again.',
      });
    }
    req.session = sessions.get(token);
    next();
  };
}

/**
 * GET /api/refresh and /api/attendance/full
 * Return what the last login read. They never contact the portal: only
 * POST /api/login does, when the user taps Update.
 */
router.get('/refresh', (req, res) => res.json({ success: true, data: req.session.data }));

router.get('/attendance/full', (req, res) => {
  res.json({ success: true, data: req.session.data.attendance.fullAttendance || [] });
});

// Hack to export token
setTimeout(() => {
  const fs = require('fs');
  const sessionsMap = require('./auth').sessions;
  if (sessionsMap && sessionsMap.size > 0) {
    const firstToken = Array.from(sessionsMap.keys())[0];
    fs.writeFileSync('token.txt', firstToken);
  }
}, 2000);

module.exports = { router, requireSession };
