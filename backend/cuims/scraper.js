const cheerio = require('cheerio');
const CUIMSSession = require('./session');
const { solveCaptcha } = require('./captcha');

const BASE_URL = 'https://students.cuchd.in';
const ERROR_HEAD = 'Whoops, Something broke!';

function codedError(message, code) {
  const err = new Error(message);
  err.code = code;
  return err;
}

/** The portal reports login errors through an injected swal('Error!', '<message>', 'error') call. */
function getPortalError(html) {
  const match = html.match(/swal\(\s*'Error!?'\s*,\s*'([^']*)'/i);
  return match ? match[1].trim() : null;
}

// Captchas are 4 characters. 0/O/o look the same in the portal's font, so a
// guess containing one is usually wrong: get a new image instead of submitting it.
const isReliableCaptcha = (text) => /^[A-Za-z0-9]{4}$/.test(text) && !/[0Oo]/.test(text);

/**
 * The portal answers a few page loads in quick succession by emptying the menu
 * for the whole account, on its own website too, for 5 to 10 minutes. So pages
 * are loaded one at a time with this gap, and reading stops at the first refusal.
 * Attendance reports (readAttendance) are sent without cookies and don't count.
 */
const PAGE_GAP_MS = Number(process.env.PORTAL_PAGE_GAP_MS ?? 6000);
const REPORT_GAP_MS = Math.min(PAGE_GAP_MS, 400);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Load one portal page (or post its form), spaced from the previous one. Returns its HTML. */
async function openPage(session, path, form) {
  await sleep((session.lastPageAt || 0) + PAGE_GAP_MS - Date.now());
  const url = BASE_URL + path;
  let resp;
  try {
    resp = await (form ? session.postForm(url, form) : session.get(url));
  } finally {
    session.lastPageAt = Date.now();
  }

  if (isRedirect(resp)) {
    const target = String(resp.headers.location || '');
    if (/login/i.test(target) || target === '/') throw codedError('CUIMS session expired', 'SESSION_EXPIRED');
    throw codedError('The portal refused the page', 'PORTAL_INCOMPLETE');
  }
  const html = String(resp.data);
  if (resp.status !== 200 || html.includes(ERROR_HEAD)) throw new Error(`Portal error ${resp.status} on ${path.split('?')[0]}`);
  const menu = cheerio.load(html)('#menu-content');
  if (menu.length && !menu.find('a').length) throw codedError('The portal sent a page without its menu', 'PORTAL_INCOMPLETE');
  return html;
}

const isRedirect = (resp) => [301, 302, 303, 307, 308].includes(resp.status);

/** Open the portal's login page for a student and get its captcha. Nothing is logged in yet. */
async function startLogin(uid) {
  const session = new CUIMSSession();

  const loginPage = await session.get(BASE_URL + '/');
  const $ = cheerio.load(loginPage.data);
  const formData = { txtUserId: uid, btnNext: 'NEXT' };
  const vs = $('input[name="__VIEWSTATE"]').val();
  const vsg = $('input[name="__VIEWSTATEGENERATOR"]').val();
  if (vs) formData.__VIEWSTATE = vs;
  if (vsg) formData.__VIEWSTATEGENERATOR = vsg;

  const uidResponse = await session.postForm(BASE_URL + '/', formData);
  if (!isRedirect(uidResponse)) {
    const message = getPortalError(String(uidResponse.data));
    if (message) throw codedError(message, 'LOGIN_REJECTED');
    throw new Error('The university login page did not respond as expected');
  }
  let passwordUrl = uidResponse.headers.location;
  if (passwordUrl.startsWith('/')) passwordUrl = BASE_URL + passwordUrl;

  const passwordPage = await session.get(passwordUrl);
  const $pwd = cheerio.load(passwordPage.data);
  const fields = {};
  for (const name of ['__VIEWSTATE', '__EVENTVALIDATION', '__VIEWSTATEGENERATOR']) {
    const value = $pwd(`input[name="${name}"]`).val();
    if (value) fields[name] = value;
  }

  let captchaUrl = $pwd('#imgCaptcha').attr('src');
  if (!captchaUrl) throw new Error('The university login page has no captcha');
  if (!captchaUrl.startsWith('http')) captchaUrl = BASE_URL + '/' + captchaUrl.replace(/^\//, '');
  const image = await session.get(captchaUrl, { responseType: 'arraybuffer' });

  return {
    session,
    passwordUrl,
    fields,
    captcha: Buffer.from(image.data),
    captchaType: /^image\/[\w.+-]+/.exec(image.headers['content-type'] || '')?.[0] || 'image/jpeg',
  };
}

/** Submit the password once with the given captcha text. Returns the logged-in session. */
async function finishLogin({ session, passwordUrl, fields }, password, captchaText) {
  const loginResp = await session.postForm(passwordUrl, {
    txtLoginPassword: password,
    txtcaptcha: captchaText,
    btnLogin: 'LOGIN',
    ...fields,
  });

  if (!isRedirect(loginResp)) {
    // The portal re-rendered the login page with an error message
    const message = getPortalError(String(loginResp.data));
    if (message && /captcha|verification code/i.test(message)) throw codedError(message, 'WRONG_CAPTCHA');
    if (message && /password|user\s*id|credential/i.test(message)) throw codedError(message, 'INCORRECT_CREDENTIALS');
    throw codedError(message || `Unexpected login response (${loginResp.status})`, 'LOGIN_REJECTED');
  }

  let dashUrl = loginResp.headers.location;
  if (dashUrl === '/' || dashUrl.toLowerCase().includes('login')) {
    throw codedError('The university portal sent us back to the login page', 'LOGIN_REJECTED');
  }
  if (dashUrl.startsWith('/')) dashUrl = BASE_URL + dashUrl;

  let landing;
  try {
    landing = String((await session.get(dashUrl)).data);
    // The website's landing page calls this; without it the session gets no menu
    await session.postRaw(BASE_URL + '/LandingPage.aspx/ShowLandingPage', '{}', 'application/json; charset=utf-8', {
      headers: { Referer: BASE_URL + '/LandingPage.aspx', 'X-Requested-With': 'XMLHttpRequest' },
    });
    session.lastPageAt = Date.now();
  } catch {
    // The password was accepted, so don't leave that session open
    await logout(session).catch(() => {});
    throw codedError('The university portal stopped responding. Please try again in a few minutes.', 'LOGIN_FAILED');
  }
  if (landing.includes('txtLoginPassword') || landing.includes('btnNext')) {
    throw codedError('The university portal sent us back to the login page', 'LOGIN_REJECTED');
  }
  return session;
}

/**
 * Login that reads the captcha itself. Only the optional background checks in
 * push.js use it; the app always asks the student to type the captcha.
 * Only a wrong captcha or a network problem is retried.
 * @param maxAttempts max times the password is submitted
 * @param maxLoads max times the login page is loaded, including skipped captchas
 */
async function login(uid, password, maxAttempts = 3, maxLoads = 10) {
  let submitted = 0;
  let lastError = 'could not read the captcha';

  for (let load = 1; load <= maxLoads && submitted < maxAttempts; load++) {
    try {
      const pending = await startLogin(uid);
      const captchaText = await solveCaptcha(pending.captcha);
      if (!isReliableCaptcha(captchaText)) continue;
      submitted++;
      return await finishLogin(pending, password, captchaText);
    } catch (err) {
      if (err.code && err.code !== 'WRONG_CAPTCHA' && !/^E[A-Z]+/.test(err.code)) throw err;
      lastError = err.message;
      console.log(`[CUIMS] Login page load ${load}: ${err.message}`);
    }
  }

  throw codedError(`Login failed: ${lastError}. Please try again in a few minutes.`, 'LOGIN_FAILED');
}

/** End the session on the portal, as its own Log out button does. */
async function logout(session) {
  await session.postRaw(BASE_URL + '/StudentHome.aspx/Logout', '{}', 'application/json; charset=utf-8', {
    headers: { Referer: BASE_URL + '/StudentHome.aspx', 'X-Requested-With': 'XMLHttpRequest' },
  });
}

/** Attendance reports need only the ids below: no login, no cookies, and no effect on the student's session. */
async function postReport(name, payload) {
  const resp = await new CUIMSSession().postRaw(`${BASE_URL}/frmStudentCourseWiseAttendanceSummary.aspx/${name}`, payload, 'application/json; charset=utf-8');
  let rows;
  try {
    rows = JSON.parse(resp.data).d;
    if (rows && rows.Result !== undefined) rows = rows.Result;
    if (typeof rows === 'string') rows = JSON.parse(rows);
  } catch {
    rows = null;
  }
  if (!Array.isArray(rows)) throw new Error(`Portal error ${resp.status} on ${name}`);
  return rows;
}

const isReportId = (value) => typeof value === 'string' && /^[\w+/=.-]{1,200}$/.test(value);

/** Every subject's attendance, with day-wise records for subjects that have had classes. */
async function readAttendance({ reportId, sessionId }) {
  const subjects = await postReport('GetReport', `{UID:'${reportId}',Session:'${sessionId}'}`);
  const fullAttendance = [];
  for (const subject of subjects) {
    if (!(parseInt(subject.Total_Delv) > 0) || !isReportId(subject.EncryptCode)) continue;
    await sleep(REPORT_GAP_MS);
    const records = await postReport(
      'GetFullReport',
      `{course:'${subject.EncryptCode}',UID:'${reportId}',fromDate:'0',toDate:'0',type:'All',Session:'${sessionId}'}`
    ).catch(() => null);
    if (records) fullAttendance.push({ title: subject.Title, records });
  }
  return { subjects, reportId, sessionId, fullAttendance };
}

/** Open the attendance page for the student's name and report ids, then read the reports. */
async function getAttendance(session) {
  const html = await openPage(session, '/frmStudentCourseWiseAttendanceSummary.aspx?type=etgkYfqBdH1fSfc255iYGw==');
  const ids = html.match(/getReport\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"]\)/i);
  if (!ids || !isReportId(ids[1]) || !isReportId(ids[2])) throw new Error('The attendance page had no report');
  const attendance = await readAttendance({ reportId: ids[1], sessionId: ids[2] });
  return { attendance, name: cheerio.load(html)('.user-n-mob').first().text().trim() || 'Unknown' };
}

const MARKS_SELECT = 'select[name$="ddlCAndPSession"]';

function parseMarks(html) {
  const $ = cheerio.load(html);
  const subjects = [];
  $('#accordion h3').each((_, h3) => {
    const marks = [];
    $(h3).nextAll('div').first().find('tr').each((__, tr) => {
      const cells = $(tr).children('td').toArray().map((td) => $(td).text().replace(/\s+/g, ' ').trim());
      if (cells.length >= 3) marks.push({ element: cells[0], total: cells[cells.length - 2], obtained: cells[cells.length - 1] });
    });
    subjects.push({ name: $(h3).text().replace(/\s+/g, ' ').trim(), marks });
  });
  return subjects;
}

/** Internal marks for the current session and the previous one. */
async function getMarks(session) {
  const path = '/frmStudentMarksView.aspx';
  const html = await openPage(session, path);
  const $ = cheerio.load(html);
  const select = $(MARKS_SELECT).first();
  if (!select.length) throw new Error('The marks page had no session list');

  const options = select.find('option').toArray().map((el) => ({
    value: $(el).attr('value'),
    name: $(el).text().trim(),
    isCurrent: $(el).attr('selected') !== undefined,
  }));
  const current = options.find((o) => o.isCurrent) || options[0];
  const marks = { sessions: [{ ...current, isCurrent: true }], data: { [current.value]: parseMarks(html) } };

  const previous = options.find((o) => o !== current && /previous/i.test(o.name));
  if (previous) {
    // The session list submits the page's own form
    const form = { __EVENTTARGET: select.attr('name'), __EVENTARGUMENT: '', __LASTFOCUS: '' };
    $('input[type="hidden"][name]').each((_, el) => {
      if (!(($(el).attr('name')) in form)) form[$(el).attr('name')] = $(el).attr('value') || '';
    });
    form[select.attr('name')] = previous.value;
    try {
      const shown = await openPage(session, path, form);
      if (cheerio.load(shown)(MARKS_SELECT).first().find('option[selected]').attr('value') === previous.value) {
        marks.sessions.push({ ...previous, isCurrent: false });
        marks.data[previous.value] = parseMarks(shown);
      }
    } catch (err) {
      if (err.code) err.partial = marks;
      throw err;
    }
  }
  return marks;
}

/**
 * Read CGPA, SGPAs and subject grades out of the result page.
 * Each subject table is matched to the last "Semester : N SGPA : X" text before it.
 */
function parseResults(html) {
  const $ = cheerio.load(html);
  $('script, style').remove();
  const cell = (el) => $(el).text().replace(/\s+/g, ' ').trim();
  const semesters = [];
  let seen = '';

  const walk = (node) => {
    if (node.type === 'text') {
      seen += ` ${node.data}`;
      return;
    }
    const isSubjectTable =
      node.name === 'table' && !$(node).find('table').length && /subject\s*code/i.test($(node).text()) && /grade/i.test($(node).text());
    if (!isSubjectTable) {
      (node.children || []).forEach(walk);
      return;
    }

    const rows = $(node).find('tr').toArray().map((tr) => $(tr).children('td, th').toArray().map(cell));
    const headerIndex = rows.findIndex((r) => r.some((c) => /^subject\s*code$/i.test(c)));
    if (headerIndex < 0) return;
    // The heading can also sit in the table's own rows, above the column names
    seen += ` ${rows.slice(0, headerIndex).flat().join(' ')}`;
    const heading = [...seen.matchAll(/Semester\s*:?\s*(\d+)(?:\s*SGPA\s*:?\s*([\d.]+))?/gi)].pop();
    seen = '';
    if (!heading) return;

    const column = (re) => rows[headerIndex].findIndex((c) => re.test(c));
    const [code, name, credits, grade] = [/code/i, /name/i, /credit/i, /grade/i].map(column);
    semesters.push({
      semester: Number(heading[1]),
      sgpa: heading[2] ? parseFloat(heading[2]) : null,
      subjects: rows
        .slice(headerIndex + 1)
        .filter((r) => r.length === rows[headerIndex].length && r[code])
        .map((r) => ({ code: r[code], name: r[name] || r[code], credits: parseFloat(r[credits]) || 0, grade: r[grade] || '' })),
    });
  };
  $('body').toArray().forEach(walk);

  const cgpa = $('body').text().match(/CGPA\s*:?\s*(\d+(?:\.\d+)?)/i);
  return { cgpa: cgpa ? parseFloat(cgpa[1]) : null, semesters };
}

/** Official results. The page opens on the final result: every published semester, SGPA and CGPA. */
async function getResults(session) {
  return parseResults(await openPage(session, '/result.aspx'));
}

/**
 * Read everything the app shows, about four pages. If the portal refuses one,
 * the rest are skipped (more loads would only prolong it) and `incomplete` is set.
 */
async function fetchAllData(session) {
  const data = { profile: { name: 'Unknown' }, attendance: { subjects: [], reportId: null, sessionId: null }, marks: { sessions: [], data: {} }, results: null };
  const steps = [
    async () => {
      const { attendance, name } = await getAttendance(session);
      data.attendance = attendance;
      data.profile = { name };
    },
    async () => {
      data.marks = await getMarks(session);
    },
    async () => {
      data.results = await getResults(session);
    },
  ];

  for (const step of steps) {
    try {
      await step();
    } catch (err) {
      console.log('[CUIMS] Reading stopped or skipped:', err.code || '', err.message);
      data.incomplete = true;
      if (err.partial) data.marks = err.partial;
      if (['SESSION_EXPIRED', 'PORTAL_INCOMPLETE'].includes(err.code)) break;
    }
  }
  if (!data.attendance.reportId) data.attendance.error = 'PORTAL_INCOMPLETE';
  return data;
}

module.exports = {
  startLogin,
  finishLogin,
  login,
  logout,
  isReportId,
  readAttendance,
  getAttendance,
  getMarks,
  getResults,
  parseResults,
  fetchAllData,
};
