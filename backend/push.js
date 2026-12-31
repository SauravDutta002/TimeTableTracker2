const webpush = require('web-push');
const { readSummary } = require('./cuims/scraper');

/**
 * Attendance alerts (Web Push).
 *
 * Checks use only the student's report id: no password, no login, no portal page
 * loads, so they never affect the university website. Everything lives in memory;
 * after a restart each phone registers again the next time the app is opened.
 */
const MINUTE = 60 * 1000;
const CLASS_HOURS_MS = 2 * MINUTE; // One small request per student each time
const OTHER_HOURS_MS = 10 * MINUTE;
const SLOWEST_MS = 30 * MINUTE;
const KEEP_AWAKE_MS = 10 * 60 * 1000;
const MAX_WATCHERS = 200;
const MAX_DEVICES = 5;
const MAX_REJECTED = 3;

// Optional env keys; generated ones work too because phones re-subscribe on open.
const vapid =
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
    : webpush.generateVAPIDKeys();
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || process.env.RENDER_EXTERNAL_URL || 'mailto:admin@example.com',
  vapid.publicKey,
  vapid.privateKey
);

// reportId -> { reportId, sessionId, subs: Map(endpoint -> subscription), last, rejected }
const watchers = new Map();

// The server POSTs to the endpoint, so only accept real browser push services.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
function isValidSubscription(sub) {
  try {
    const url = new URL(sub.endpoint);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname) && !!sub.keys.p256dh && !!sub.keys.auth;
  } catch {
    return false;
  }
}

/** Register a device. Returns false if the university doesn't know the report id. */
async function subscribe({ reportId, sessionId }, sub, welcome) {
  let w = watchers.get(reportId);
  if (!w || w.sessionId !== sessionId) {
    const last = await readSummary({ reportId, sessionId });
    if (!last.length) return false;
    w = { reportId, sessionId, subs: watchers.get(reportId)?.subs || new Map(), last, rejected: 0 };
    if (!watchers.has(reportId) && watchers.size >= MAX_WATCHERS) throw new Error('Too many devices registered');
    watchers.set(reportId, w);
  }
  w.subs.delete(sub.endpoint);
  if (w.subs.size >= MAX_DEVICES) w.subs.delete(w.subs.keys().next().value);
  w.subs.set(sub.endpoint, sub);
  if (welcome) {
    await send(w, { title: 'Attendance alerts are on', body: "You'll hear when a class is marked, usually within 2 minutes", tag: 'alerts-on' }, [sub]);
  }
  return true;
}

function unsubscribe(reportId, endpoint) {
  const w = watchers.get(reportId);
  if (!w) return;
  w.subs.delete(endpoint);
  if (w.subs.size === 0) watchers.delete(reportId);
}

async function send(w, payload, subs = [...w.subs.values()]) {
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 12 * 60 * 60, urgency: 'high', timeout: 15000 });
      } catch (err) {
        console.log('[Alerts] Send failed:', err.statusCode || err.message);
        if (err.statusCode === 404 || err.statusCode === 410) unsubscribe(w.reportId, sub.endpoint);
      }
    })
  );
}

/** Compare class counts and describe each subject that changed. */
function diffAttendance(before, after) {
  const count = (value) => parseInt(value) || 0;
  const out = [];
  for (const now of after) {
    const old = before.find((s) => s.Title === now.Title);
    if (!old) continue;
    const total = count(now.Total_Delv);
    const attended = count(now.Total_Attd);
    const held = total - count(old.Total_Delv);
    const gained = attended - count(old.Total_Attd);
    if (held < 0 || (held === 0 && gained === 0)) continue;

    const present = Math.min(held, Math.max(0, gained));
    let title;
    if (held === 0) title = 'Attendance changed';
    else if (held === 1) title = present ? 'Marked present ✅' : 'Marked absent ❌';
    else title = [present && `${present} present ✅`, held - present && `${held - present} absent ❌`].filter(Boolean).join(', ');
    out.push({
      title,
      body: `${now.Title}\n${attended} of ${total} attended (${((attended / total) * 100).toFixed(1)}%)`,
      tag: `att-${now.Title}-${total}-${attended}`,
    });
  }
  return out;
}

async function check(w) {
  const subjects = await readSummary(w);
  if (!subjects.length) {
    // The id stopped working, for example at the end of a semester
    if (++w.rejected < MAX_REJECTED) return;
    watchers.delete(w.reportId);
    await send(w, { title: 'Attendance alerts paused', body: 'Open the app and type the captcha to turn them back on', tag: 'alerts-paused' });
    return;
  }
  w.rejected = 0;
  const updates = diffAttendance(w.last, subjects);
  w.last = subjects;
  for (const update of updates) await send(w, update);
}

/** Mon-Sat between two hours, India time */
function isBetween(from, to, ms = Date.now()) {
  const ist = new Date(ms + 5.5 * 60 * MINUTE);
  return ist.getUTCDay() !== 0 && ist.getUTCHours() >= from && ist.getUTCHours() < to;
}
const isCollegeTime = (ms) => isBetween(9, 21, ms);

/** Time until the next check: short in class hours, doubling while the university doesn't answer. */
function nextDelay(failures, ms) {
  const base = isBetween(9, 18, ms) ? CLASS_HOURS_MS : OTHER_HOURS_MS;
  return Math.min(base * 2 ** failures, SLOWEST_MS);
}

/** Returns false if the university didn't answer, and leaves the other students for the next round. */
async function checkAll() {
  for (const w of [...watchers.values()]) {
    try {
      await check(w);
    } catch (err) {
      console.log('[Alerts] Check failed:', err.message);
      return false;
    }
  }
  return true;
}

function start() {
  let failures = 0;
  const loop = async () => {
    if (isCollegeTime()) failures = (await checkAll()) ? 0 : failures + 1;
    setTimeout(loop, nextDelay(failures));
  };
  setTimeout(loop, nextDelay(0));

  // A free Render server sleeps without visitors and would forget the devices
  if (process.env.RENDER_EXTERNAL_URL) {
    setInterval(() => {
      if (watchers.size) fetch(`${process.env.RENDER_EXTERNAL_URL}/health`).catch(() => {});
    }, KEEP_AWAKE_MS);
  }
}

module.exports = { publicKey: vapid.publicKey, isValidSubscription, subscribe, unsubscribe, start, _test: { watchers, checkAll, diffAttendance, isCollegeTime, nextDelay } };
