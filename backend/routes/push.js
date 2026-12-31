const express = require('express');
const push = require('../push');
const { isReportId } = require('../cuims/scraper');

const router = express.Router();

router.get('/key', (req, res) => res.json({ success: true, key: push.publicKey }));

/** Body: { subscription, reportId, sessionId, welcome }. Safe to repeat on every app open. */
router.post('/subscribe', async (req, res) => {
  const { subscription, reportId, sessionId, welcome } = req.body;
  if (!isReportId(reportId) || !isReportId(sessionId) || !push.isValidSubscription(subscription)) {
    return res.status(400).json({ success: false, error: 'Could not turn on alerts on this device' });
  }
  try {
    if (await push.subscribe({ reportId, sessionId }, subscription, welcome === true)) return res.json({ success: true });
    res.status(409).json({ success: false, error: 'Please sign in again to turn on alerts', code: 'NEEDS_LOGIN' });
  } catch (err) {
    console.log('[Alerts] Subscribe failed:', err.message);
    res.status(502).json({ success: false, error: 'Could not turn on alerts. Try again in a few minutes' });
  }
});

router.post('/unsubscribe', (req, res) => {
  const { reportId, endpoint } = req.body;
  if (typeof reportId === 'string' && typeof endpoint === 'string') push.unsubscribe(reportId, endpoint);
  res.json({ success: true });
});

module.exports = router;
