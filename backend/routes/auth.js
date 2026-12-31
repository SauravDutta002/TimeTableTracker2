const express = require('express');
const { randomUUID } = require('crypto');
const { startLogin, finishLogin, logout, fetchAllData, isReportId, readAttendance } = require('../cuims/scraper');
const push = require('../push');

const router = express.Router();

// In-memory session store: token → { cuimsSession, data, loginTime }
const sessions = new Map();

// Login pages waiting for the student to type the captcha: loginId → { uid, page, at }
const waiting = new Map();
const WAIT_MS = 5 * 60 * 1000;
const MAX_WAITING = 100;

/** Read everything, then end the session on the portal. */
async function readPortal(cuimsSession) {
  try {
    return await fetchAllData(cuimsSession);
  } finally {
    await logout(cuimsSession).catch((err) => console.log('[Auth] Portal logout failed:', err.message));
  }
}

/** Codes the app acts on; anything else is an unexpected problem with the portal. */
const STATUS = { WRONG_CAPTCHA: 400, INCORRECT_CREDENTIALS: 401, LOGIN_REJECTED: 502, LOGIN_FAILED: 502 };

function sendError(res, err) {
  console.error('[Auth] Login problem:', err.code || '', err.message);
  const known = err.code in STATUS;
  res.status(known ? STATUS[err.code] : 502).json({
    success: false,
    error: known ? err.message : 'The university portal is not responding. Try again in a few minutes',
    code: known ? err.code : 'PORTAL_ERROR',
  });
}

/**
 * POST /api/login/start
 * Body: { uid }. Opens the portal's login page and returns its captcha as an image.
 */
router.post('/login/start', async (req, res) => {
  const uid = String(req.body.uid || '').trim();
  if (!uid) return res.status(400).json({ success: false, error: 'University ID is required' });

  try {
    const page = await startLogin(uid);
    for (const [id, w] of waiting) if (Date.now() - w.at > WAIT_MS) waiting.delete(id);
    if (waiting.size >= MAX_WAITING) waiting.delete(waiting.keys().next().value);
    const loginId = randomUUID();
    waiting.set(loginId, { uid, page, at: Date.now() });
    res.json({ success: true, loginId, captcha: `data:${page.captchaType};base64,${page.captcha.toString('base64')}` });
  } catch (err) {
    sendError(res, err);
  }
});

/**
 * POST /api/login/finish
 * Body: { loginId, password, captcha }. Submits the password exactly once.
 * Response: { success, token, data: { profile, attendance, marks, timetable, results } }
 */
router.post('/login/finish', async (req, res) => {
  const { loginId, password } = req.body;
  const captcha = String(req.body.captcha || '').trim();
  if (!password || !captcha) return res.status(400).json({ success: false, error: 'Password and captcha are required' });

  const pending = waiting.get(loginId);
  waiting.delete(loginId); // Each captcha works once
  if (!pending || Date.now() - pending.at > WAIT_MS) {
    return res.status(400).json({ success: false, error: 'That captcha has expired', code: 'WRONG_CAPTCHA' });
  }

  try {
    const cuimsSession = await finishLogin(pending.page, password, captcha);
    const data = await readPortal(cuimsSession);
    const token = randomUUID();
    sessions.set(token, { cuimsSession, data, uid: pending.uid, loginTime: Date.now() });
    res.json({ success: true, token, data });
  } catch (err) {
    sendError(res, err);
  }
});

/**
 * POST /api/attendance
 * Body: { reportId, sessionId } from an earlier login. Refreshes attendance
 * without logging in, so it never affects the student's university session.
 */
router.post('/attendance', async (req, res) => {
  const { reportId, sessionId } = req.body;
  if (!isReportId(reportId) || !isReportId(sessionId)) return res.status(400).json({ success: false, error: 'Sign in first', code: 'NEEDS_LOGIN' });
  try {
    const attendance = await readAttendance({ reportId, sessionId });
    if (!attendance.subjects.length) return res.status(409).json({ success: false, error: 'Please sign in again to get your attendance', code: 'NEEDS_LOGIN' });
    res.json({ success: true, attendance });
  } catch (err) {
    sendError(res, err);
  }
});

/** Older installed copies of the app logged in by themselves here. Never do that again. */
router.post('/login', (req, res) => {
  res.status(410).json({ success: false, code: 'APP_OUTDATED', error: 'Close the app fully and open it again to get the new version' });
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
