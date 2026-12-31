const express = require('express');
const { createHash, randomUUID } = require('crypto');
const { login, logout, fetchAllData, getFullAttendance } = require('../cuims/scraper');
const push = require('../push');

const router = express.Router();

// In-memory session store: token → { cuimsSession, data, loginTime }
const sessions = new Map();

// uid + password hash → login in progress, so two taps or devices share one portal login
const inProgress = new Map();

/**
 * Log in, read everything, and log out again. The portal breaks the website's
 * menu for a student who has a second session open, so never leave one behind.
 */
async function readPortal(uid, password) {
  const cuimsSession = await login(uid, password);
  try {
    const data = await fetchAllData(cuimsSession);
    const { attendance } = data;
    if (attendance.reportId) {
      const held = attendance.subjects.filter((s) => parseInt(s.Total_Delv) > 0);
      attendance.fullAttendance = await getFullAttendance(cuimsSession, held, attendance.reportId, attendance.sessionId).catch(() => undefined);
    }
    return { cuimsSession, data };
  } finally {
    await logout(cuimsSession)
      .catch(() => logout(cuimsSession))
      .catch((err) => console.log('[Auth] Portal logout failed:', err.message));
  }
}

/**
 * POST /api/login
 * Body: { uid: string, password: string }
 * Response: { success, token, data: { profile, attendance, marks, timetable } }
 */
router.post('/login', async (req, res) => {
  const { uid, password } = req.body;

  if (!uid || !password) {
    return res.status(400).json({
      success: false,
      error: 'UID and password are required',
    });
  }

  try {
    console.log(`[Auth] Login request for UID: ${uid}`);

    const key = `${String(uid).trim().toUpperCase()}:${createHash('sha256').update(String(password)).digest('hex')}`;
    if (!inProgress.has(key)) {
      inProgress.set(key, readPortal(uid, password).finally(() => inProgress.delete(key)));
    }
    const { cuimsSession, data } = await inProgress.get(key);

    // Create session token
    const token = randomUUID();
    sessions.set(token, {
      cuimsSession,
      data,
      uid,
      loginTime: Date.now(),
    });

    console.log(`[Auth] Login complete for ${uid}, token: ${token.slice(0, 8)}...`);

    res.json({
      success: true,
      token,
      data,
    });
  } catch (err) {
    console.error(`[Auth] Login failed for ${uid}:`, err.message);

    const status = err.code === 'INCORRECT_CREDENTIALS' ? 401 : 500;
    res.status(status).json({
      success: false,
      error: err.message || 'Login failed',
      code: err.code || 'UNKNOWN_ERROR',
    });
  }
});

/**
 * POST /api/logout
 */
router.post('/logout', (req, res) => {
  const token = req.headers['x-session-token'];
  const entry = sessions.get(token);
  if (entry) {
    push.unsubscribe(entry.uid, req.body && req.body.endpoint);
    sessions.delete(token);
  }
  res.json({ success: true });
});

// Export sessions map for use in data routes
router.sessions = sessions;

module.exports = router;
