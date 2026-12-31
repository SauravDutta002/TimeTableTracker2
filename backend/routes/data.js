const express = require('express');
const { fetchAllData } = require('../cuims/scraper');
const push = require('../push');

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

/** Push notification setup: public key, then register this device. */
router.get('/push/key', (req, res) => res.json({ success: true, key: push.publicKey }));

router.post('/push/subscribe', (req, res) => {
  const { subscription, password } = req.body;
  if (typeof password !== 'string' || !password || !push.isValidSubscription(subscription)) {
    return res.status(400).json({ success: false, error: 'Invalid subscription' });
  }
  push.subscribe(req.session, password, subscription);
  res.json({ success: true });
});

/**
 * GET /api/refresh
 * Re-fetches all data from CUIMS using the stored session.
 */
router.get('/refresh', async (req, res) => {
  try {
    let data = await fetchAllData(req.session.cuimsSession);
    if (['SESSION_EXPIRED', 'PORTAL_INCOMPLETE'].includes(data.attendance.error) && (await push.renewFor(req.session))) {
      data = await fetchAllData(req.session.cuimsSession);
    }

    // Only an expired session should make the client log in again.
    // Never overwrite good cached data with a failed fetch.
    // A menu-less session never recovers, so replace it: hourly by itself, or
    // after two minutes when the user pressed the button (?force=1).
    const retryAfter = req.query.force === '1' ? 2 * 60 * 1000 : 60 * 60 * 1000;
    const staleIncomplete =
      data.attendance.error === 'PORTAL_INCOMPLETE' && Date.now() - req.session.loginTime > retryAfter;
    if (data.attendance.error && data.attendance.error !== 'SESSION_EXPIRED' && !staleIncomplete) {
      return res.status(502).json({
        success: false,
        error: 'The university portal sent no data this time. Try again in a few minutes',
      });
    }
    if (data.attendance.error) {
      console.log('[API] /refresh: CUIMS session expired');
      return res.status(401).json({
        success: false,
        error: 'CUIMS session expired. Please login again.',
      });
    }

    req.session.data = data; // Update cached data
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Failed to refresh data. Session may have expired.',
    });
  }
});

/**
 * GET /api/attendance/full
 * Fetches day-wise attendance records for all subjects.
 */
router.get('/test_attendance', async (req, res) => {
  const { cuimsSession, data } = req.session;
  const subj = data.attendance.subjects[0];
  
  if (!subj) return res.send('No subject');
  
  try {
    // 1. Visit main attendance page
    await cuimsSession.get('https://students.cuchd.in/frmStudentAttendanceSummary.aspx');
    
    // 2. Fetch specific class attendance
    const targetUrl = 'https://students.cuchd.in/frmStudentCourseWiseAttendanceSummary.aspx?type=' + encodeURIComponent(subj.EncryptCode);
    const resp = await cuimsSession.get(targetUrl, {
       headers: { Referer: 'https://students.cuchd.in/frmStudentAttendanceSummary.aspx' }
    });
    
    res.json({
      url: targetUrl,
      status: resp.status,
      length: resp.data.length,
      data: resp.data.substring(0, 500)
    });
  } catch (err) {
    res.json({ error: err.message });
  }
});

router.get('/attendance/full', async (req, res) => {
  console.log('[API] /attendance/full hit!');
  try {
    const { cuimsSession, data } = req.session;
    
    if (!data || !data.attendance || !data.attendance.reportId) {
      console.log('[API] /attendance/full failed: Missing basic attendance data');
      return res.status(400).json({
        success: false,
        error: 'Basic attendance data is required before fetching full attendance.',
      });
    }
    
    console.log('[API] subjects:', data.attendance.subjects.length, 'first subject encryptCode:', data.attendance.subjects[0]?.EncryptCode);

    const { getFullAttendance } = require('../cuims/scraper');
    const fullAttendance = await getFullAttendance(
      cuimsSession,
      data.attendance.subjects,
      data.attendance.reportId,
      data.attendance.sessionId
    );

    console.log('[API] fullAttendance result length:', fullAttendance.length);
    res.json({ success: true, data: fullAttendance });
  } catch (err) {
    console.error('[API] /attendance/full error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch full attendance.',
    });
  }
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
