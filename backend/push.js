const webpush = require('web-push');
const { login, getAttendance } = require('./cuims/scraper');

/**
 * Background attendance checks + Web Push.
 *
 * Everything here, including the password needed to log in again, lives only in
 * memory. After a server restart the app re-registers the next time it is opened.
 *
 * To stay gentle on the portal, checks reuse one session and a new login happens
 * only when that session expires, at most once per LOGIN_GAP_MS.
 */
const POLL_MS = 15 * 60 * 1000;
const LOGIN_GAP_MS = 60 * 60 * 1000;
const MAX_LOGIN_FAILURES = 3;

// Optional env keys; generated ones work too because clients re-subscribe on open.
const vapid =
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
    : webpush.generateVAPIDKeys();
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || process.env.RENDER_EXTERNAL_URL || 'mailto:admin@example.com',
  vapid.publicKey,
  vapid.privateKey
);

// UID -> { uid, password, entry, subs, last, nextLoginAt, failures, renewing }
const watchers = new Map();
const keyOf = (uid) => String(uid).trim().toUpperCase();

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

function subscribe(entry, password, sub) {
  const key = keyOf(entry.uid);
  let w = watchers.get(key);
  if (!w) {
    w = { uid: entry.uid, subs: new Map(), last: entry.data.attendance.subjects };
    watchers.set(key, w);
  }
  Object.assign(w, { entry, password, failures: 0, nextLoginAt: entry.loginTime + LOGIN_GAP_MS });
  w.subs.set(sub.endpoint, sub);
}

function unsubscribe(uid, endpoint) {
  const w = watchers.get(keyOf(uid));
  if (!w) return;
  w.subs.delete(endpoint);
  if (w.subs.size === 0) watchers.delete(keyOf(uid));
}

async function send(w, payload) {
  await Promise.all(
    [...w.subs.values()].map(async (sub) => {
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 12 * 60 * 60, urgency: 'high', timeout: 15000 });
      } catch (err) {
        console.log('[Push] Send failed:', err.statusCode || err.message);
        if (err.statusCode === 404 || err.statusCode === 410) unsubscribe(w.uid, sub.endpoint);
      }
    })
  );
}

/** Compare class counts and describe each newly marked subject. */
function diffAttendance(oldSubjects, newSubjects) {
  const out = [];
  for (const now of newSubjects) {
    const old = oldSubjects.find((s) => s.Title === now.Title);
    // The home-page fallback has no counts (null), so it can't be compared
    if (!old || old.Total_Delv == null || now.Total_Delv == null) continue;
    const held = (parseInt(now.Total_Delv) || 0) - (parseInt(old.Total_Delv) || 0);
    if (held <= 0) continue;
    const present = Math.min(held, Math.max(0, (parseInt(now.Total_Attd) || 0) - (parseInt(old.Total_Attd) || 0)));
    const absent = held - present;
    const text =
      held === 1
        ? present ? 'Marked Present ✅' : 'Marked Absent ❌'
        : [present && `${present} Present ✅`, absent && `${absent} Absent ❌`].filter(Boolean).join(', ');
    out.push({
      title: 'ATTENDANCE UPDATE',
      body: `${text}\n${now.Title}`,
      tag: `att-${now.Title}-${parseInt(now.Total_Delv)}`,
    });
  }
  return out;
}

/** Log in again for a watched user. Returns true if the session was renewed. */
function renew(w) {
  if (w.renewing) return w.renewing;
  if (Date.now() < w.nextLoginAt) return Promise.resolve(false);
  w.nextLoginAt = Date.now() + LOGIN_GAP_MS;
  w.renewing = (async () => {
    try {
      w.entry.cuimsSession = await login(w.uid, w.password, 2);
      w.entry.loginTime = Date.now();
      w.failures = 0;
      return true;
    } catch (err) {
      w.failures++;
      console.log(`[Push] Re-login failed: ${err.code}`);
      if (err.code === 'INCORRECT_CREDENTIALS' || w.failures >= MAX_LOGIN_FAILURES) {
        watchers.delete(keyOf(w.uid));
        await send(w, {
          title: 'Attendance alerts paused',
          body: 'Could not log in to the university portal. Open the app to sign in again.',
          tag: 'login-problem',
        });
      }
      return false;
    } finally {
      w.renewing = null;
    }
  })();
  return w.renewing;
}

/** Used by /refresh: renew the session behind a token, if this user has alerts on. */
async function renewFor(entry) {
  const w = watchers.get(keyOf(entry.uid));
  return !!w && w.entry === entry && renew(w);
}

async function check(w) {
  let attendance;
  try {
    attendance = await getAttendance(w.entry.cuimsSession);
  } catch (err) {
    if (!['SESSION_EXPIRED', 'PORTAL_INCOMPLETE'].includes(err.code) || !(await renew(w))) return;
    attendance = await getAttendance(w.entry.cuimsSession);
  }
  // Keep the last good counts if the portal returned nothing or only percentages
  if (!attendance.subjects.some((s) => s.Total_Delv != null)) return;
  const updates = diffAttendance(w.last, attendance.subjects);
  w.last = attendance.subjects;
  for (const update of updates) await send(w, update);
}

/** Mon-Sat, 9:00-20:00 India time */
function isCollegeTime(ms = Date.now()) {
  const ist = new Date(ms + 5.5 * 60 * 60 * 1000);
  return ist.getUTCDay() !== 0 && ist.getUTCHours() >= 9 && ist.getUTCHours() < 20;
}

async function checkAll() {
  if (!isCollegeTime()) return;
  for (const w of [...watchers.values()]) {
    await check(w).catch((err) => console.log('[Push] Check failed:', err.message));
  }
}

function start() {
  const loop = async () => {
    await checkAll();
    setTimeout(loop, POLL_MS);
  };
  setTimeout(loop, POLL_MS);
}

module.exports = {
  publicKey: vapid.publicKey, isValidSubscription, subscribe, unsubscribe, renewFor, start,
  _test: { watchers, check, diffAttendance, isCollegeTime },
};
