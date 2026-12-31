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
 * Login to CUIMS with auto-captcha solving.
 * Only a wrong captcha or a network problem is retried. Any other rejection
 * stops at once, so a bad password is never submitted repeatedly.
 * @param maxAttempts max times the password is submitted
 * @param maxLoads max times the login page is loaded, including skipped captchas
 */
async function login(uid, password, maxAttempts = 3, maxLoads = 10) {
  let submitted = 0;
  let lastError = 'could not read the captcha';

  for (let load = 1; load <= maxLoads && submitted < maxAttempts; load++) {
    try {
      console.log(`[CUIMS] Login page load ${load}/${maxLoads}, submitted ${submitted}/${maxAttempts}`);
      const session = new CUIMSSession();

      // Step 1: GET login page
      const loginPage = await session.get(BASE_URL + '/');
      const $ = cheerio.load(loginPage.data);

      const formData = { txtUserId: uid, btnNext: 'NEXT' };
      const vs = $('input[name="__VIEWSTATE"]').val();
      const vsg = $('input[name="__VIEWSTATEGENERATOR"]').val();
      if (vs) formData.__VIEWSTATE = vs;
      if (vsg) formData.__VIEWSTATEGENERATOR = vsg;

      // Step 2: POST UID
      const uidResponse = await session.postForm(BASE_URL + '/', formData);

      if (![301, 302, 303, 307, 308].includes(uidResponse.status)) {
        throw new Error('UID submission failed — unexpected response');
      }

      let passwordUrl = uidResponse.headers.location || uidResponse.headers['Location'];
      if (passwordUrl.startsWith('/')) passwordUrl = BASE_URL + passwordUrl;

      // Step 3: GET password page
      const passwordPage = await session.get(passwordUrl);
      const $pwd = cheerio.load(passwordPage.data);

      // Step 4: Download captcha image & solve
      const captchaSrc = $pwd('#imgCaptcha').attr('src');
      let captchaUrl = captchaSrc;
      if (!captchaUrl.startsWith('http')) {
        captchaUrl = BASE_URL + '/' + captchaUrl.replace(/^\//, '');
      }

      const captchaResp = await session.get(captchaUrl, { responseType: 'arraybuffer' });
      const captchaBuffer = Buffer.from(captchaResp.data);
      const captchaText = await solveCaptcha(captchaBuffer);
      console.log(`[CUIMS]   Captcha solved: "${captchaText}"`);
      if (!isReliableCaptcha(captchaText)) continue;

      // Step 5: POST password + captcha
      const pwdData = {
        txtLoginPassword: password,
        txtcaptcha: captchaText,
        btnLogin: 'LOGIN',
      };
      const vs2 = $pwd('input[name="__VIEWSTATE"]').val();
      const ev = $pwd('input[name="__EVENTVALIDATION"]').val();
      const vsg2 = $pwd('input[name="__VIEWSTATEGENERATOR"]').val();
      if (vs2) pwdData.__VIEWSTATE = vs2;
      if (ev) pwdData.__EVENTVALIDATION = ev;
      if (vsg2) pwdData.__VIEWSTATEGENERATOR = vsg2;

      submitted++;
      const loginResp = await session.postForm(passwordUrl, pwdData);

      if ([301, 302, 303, 307, 308].includes(loginResp.status)) {
        let dashUrl = loginResp.headers.location || loginResp.headers['Location'];
        
        // If it redirects back to the login page, it failed
        if (dashUrl === '/' || dashUrl.toLowerCase().includes('login')) {
            throw codedError('The university portal sent us back to the login page', 'LOGIN_REJECTED');
        }

        if (dashUrl.startsWith('/')) dashUrl = BASE_URL + dashUrl;
        let dashResp = await session.get(dashUrl);
        
        // Bypass the "Today's Highlight" landing page to get the real menu
        if (dashResp.data.includes("Today's Highlight") || dashResp.data.includes('LandingPage.aspx')) {
            console.log('[CUIMS] Bypassing LandingPage to fetch StudentHome.aspx...');
            dashResp = await session.get(BASE_URL + '/StudentHome.aspx');
        }

        // If the resulting dashboard is actually just the login page again
        if (dashResp.data.includes('txtLoginPassword') || dashResp.data.includes('btnNext')) {
            throw codedError('The university portal sent us back to the login page', 'LOGIN_REJECTED');
        }

        session.dashHtml = dashResp.data; // Save dashboard HTML
        console.log('[CUIMS]   Login successful!');
        return session;
      }

      // No redirect: the portal re-rendered the login page with an error message
      const message = getPortalError(String(loginResp.data));
      if (message && /captcha|verification code/i.test(message)) {
        throw new Error(message);
      }
      if (message && /password|user\s*id|credential/i.test(message)) {
        throw codedError(message, 'INCORRECT_CREDENTIALS');
      }
      throw codedError(message || `Unexpected login response (${loginResp.status})`, 'LOGIN_REJECTED');
    } catch (err) {
      if (err.code === 'INCORRECT_CREDENTIALS' || err.code === 'LOGIN_REJECTED') throw err;
      lastError = err.message;
      console.log(`[CUIMS]   Load ${load} error: ${err.message}`);
    }
  }

  throw codedError(`Login failed: ${lastError}. Please try again in a few minutes.`, 'LOGIN_FAILED');
}

/**
 * Fetch student's full name from the profile page.
 */
async function getProfile(session) {
  const url = BASE_URL + '/frmAccountStudentDetails.aspx';
  const resp = await session.get(url);

  if (resp.data.includes(ERROR_HEAD)) {
    throw new Error('UIMS internal error fetching profile');
  }

  const $ = cheerio.load(resp.data);
  const name = $('.user-n-mob').text().trim() || 'Unknown';

  return { name };
}

/**
 * Fetch attendance summary for the current session.
 * Returns: { subjects: [...], sessionId, reportId }
 */
const ATTENDANCE_LINK_SEL = 'a[href*="frmStudentCourseWiseAttendanceSummary.aspx"]';

/**
 * Find the attendance page link. The home page loads its menu via AJAX,
 * so fall back to calling StudentHome.aspx/DisplaySubjectDetails ourselves.
 */
async function findAttendanceUrl(session) {
  let link = null;
  if (session.dashHtml) {
    link = cheerio.load(session.dashHtml)(ATTENDANCE_LINK_SEL).first().attr('href');
  }

  if (!link) return null;
  const url = link.startsWith('http') ? link : BASE_URL + '/' + link.replace(/^\//, '');
  console.log(`[CUIMS] Found attendance URL: ${url}`);
  return url;
}

/**
 * Fallback: the home page's "My Course & Attendance" table
 * (StudentHome.aspx/DisplaySubjectDetails) only has subject, sem and %.
 */
async function getHomeSummary(session) {
  const resp = await session.postRaw(BASE_URL + '/StudentHome.aspx/DisplaySubjectDetails', '{}', 'application/json', {
    headers: { Referer: BASE_URL + '/StudentHome.aspx', 'X-Requested-With': 'XMLHttpRequest' },
  });
  let d;
  try {
    d = JSON.parse(resp.data).d;
  } catch {
    // A logged-in session always gets JSON here; a page or redirect means it expired
    if (resp.status >= 500) throw new Error(`Portal error ${resp.status} fetching attendance`);
    throw codedError('CUIMS session expired', 'SESSION_EXPIRED');
  }
  if (typeof d !== 'string') throw codedError('CUIMS session expired', 'SESSION_EXPIRED');
  const $ = cheerio.load(d);
  const subjects = [];
  $('table tr').each((_, tr) => {
    const tds = $(tr).find('td');
    if (tds.length < 3) return;
    const pct = parseFloat($(tds[2]).text().trim());
    subjects.push({
      Title: $(tds[0]).text().replace(/\s+/g, ' ').trim(),
      Total_Delv: null,
      Total_Attd: null,
      TotalPercentage: isNaN(pct) ? 0 : pct,
      EncryptCode: '',
    });
  });
  console.log(`[CUIMS] Using home summary fallback (${subjects.length} subjects, no class counts).`);
  return { subjects, sessionId: null, reportId: null };
}

async function getAttendance(session) {
  const url = await findAttendanceUrl(session);
  if (!url) {
    // Some logins get a home page without its menu; every data page then fails
    // for that whole session, and only a later login fixes it.
    const summary = await getHomeSummary(session);
    if (summary.subjects.length === 0) {
      throw codedError('The portal opened without its menu', 'PORTAL_INCOMPLETE');
    }
    return summary;
  }

  const resp = await session.get(url);

  const location = String(resp.headers.location || '');
  if ([301, 302, 303, 307, 308].includes(resp.status)) {
    console.log(`[CUIMS] Attendance page redirected to ${location}`);
    return getHomeSummary(session);
  }
  if (typeof resp.data === 'string' && resp.data.includes(ERROR_HEAD)) {
    throw new Error('UIMS internal error fetching attendance');
  }

  const html = resp.data;

  // Extract report ID and session ID via robust regex
  const reportMatch = html.match(/getReport\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"]\)/i);
  const reportId = reportMatch ? reportMatch[1] : null;
  const sessionId = reportMatch ? reportMatch[2] : null;

  if (!sessionId || !reportId) {
    console.log('[CUIMS] Failed to find reportId.');
    return getHomeSummary(session);
  }

  // Fetch JSON attendance data
  const reportUrl =
    BASE_URL + '/frmStudentCourseWiseAttendanceSummary.aspx/GetReport';
  const jsonData = `{UID:'${reportId}',Session:'${sessionId}'}`;
  const reportResp = await session.postRaw(reportUrl, jsonData);

  const parsed = JSON.parse(reportResp.data);
  const subjects = typeof parsed.d === 'string' ? JSON.parse(parsed.d) : parsed.d || [];

  return { subjects, sessionId, reportId };
}

/**
 * Fetch day-wise attendance for each subject.
 */
async function getFullAttendance(session, subjects, reportId, sessionId) {
  const results = [];
  
  let attendanceMainUrl = BASE_URL + '/frmStudentAttendanceSummary.aspx';
  try {
    if (session.dashHtml) {
      const cheerio = require('cheerio');
      const $ = cheerio.load(session.dashHtml);
      const link = $('a[href*="frmStudentAttendanceSummary.aspx"]').first().attr('href');
      if (link) {
        attendanceMainUrl = link.startsWith('http') ? link : BASE_URL + '/' + link.replace(/^\//, '');
      }
    }
    await session.get(attendanceMainUrl);
  } catch (e) {}

  for (const subj of subjects) {
    const encryptCode = subj.EncryptCode || '';
    if (!encryptCode) {
      results.push({ title: subj.Title, records: [] });
      continue;
    }

    try {
      const pageUrl = BASE_URL + `/frmStudentCourseWiseAttendanceSummary.aspx?type=${encodeURIComponent(encryptCode)}`;
      const pageResp = await session.get(pageUrl, {
        headers: { Referer: attendanceMainUrl }
      });
      
      const cheerio = require('cheerio');
      const $page = cheerio.load(pageResp.data);
      
      // Extract hidden fields from the specific course page
      // Often ASP.NET stores these in inputs or script tags.
      let hiddenCourse = $page('input[name*="course"], input[id*="course"], input[id*="Course"]').val() || '';
      let hiddenUID = $page('input[name*="UID"], input[id*="UID"]').val() || reportId;
      let hiddenSession = $page('input[name*="Session"], input[id*="Session"]').val() || sessionId;
      
      // Sometimes they are in javascript variables
      if (!hiddenCourse) {
         const html = pageResp.data;
         const courseMatch = html.match(/course\s*:\s*['"]([^'"]+)['"]/);
         if (courseMatch) hiddenCourse = courseMatch[1];
         
         const uidMatch = html.match(/UID\s*:\s*['"]([^'"]+)['"]/);
         if (uidMatch) hiddenUID = uidMatch[1];
         
         const sessionMatch = html.match(/Session\s*:\s*['"]([^'"]+)['"]/);
         if (sessionMatch) hiddenSession = sessionMatch[1];
      }
      
      // Fallback to encryptCode if we still couldn't find it (unlikely)
      if (!hiddenCourse) hiddenCourse = encryptCode;

      const fullReportUrl = BASE_URL + '/frmStudentCourseWiseAttendanceSummary.aspx/GetFullReport';
      const payload = `{course:'${hiddenCourse}',UID:'${hiddenUID}',fromDate:'0',toDate:'0',type:'All',Session:'${hiddenSession}'}`;
      
      const resp = await session.postRaw(fullReportUrl, payload, 'application/json', {
        headers: { Referer: pageUrl }
      });
      
      const parsed = JSON.parse(resp.data);
      let dVal = parsed.d;
      
      if (dVal && typeof dVal === 'object' && typeof dVal.Result === 'string') {
        dVal = dVal.Result;
      }

      let records = [];
      if (typeof dVal === 'string') {
        try {
          records = JSON.parse(dVal);
        } catch {
          records = [];
        }
      } else if (Array.isArray(dVal)) {
        records = dVal;
      } else {
        records = dVal || [];
      }
      
      console.log(`\n=== ATTENDANCE FOR: ${subj.Title} ===`);
      if (records.length > 0) {
        records.slice(0, 5).forEach((r, idx) => {
           console.log(`  [${idx+1}] Date: ${r.AttDate}, Status: ${(r.Status || r.AttendanceCode) === 'P' ? 'PRESENT' : 'ABSENT'}`);
        });
        console.log(`  (Showing first 5 out of ${records.length} records)`);
      } else {
        console.log(`  No records found.`);
      }
      console.log(`=====================================\n`);

      results.push({
        title: subj.Title,
        records: records,
      });
    } catch (err) {
      console.log('[CUIMS] getFullAttendance error for', subj.Title, err.message);
      results.push({ title: subj.Title, records: [] });
    }
  }

  return results;
}

/**
 * Fetch available sessions and marks for each session.
 */
async function getMarksAllSessions(session) {
  // Dynamically find the marks URL from the dashboard menu
  let marksUrl = BASE_URL + '/frmStudentMarksView.aspx';
  if (session.dashHtml) {
    const $ = cheerio.load(session.dashHtml);
    const link = $('a[href*="frmStudentMarksView.aspx"]').first().attr('href');
    if (link) {
      marksUrl = link.startsWith('http') ? link : BASE_URL + '/' + link.replace(/^\//, '');
      console.log(`[CUIMS] Found dynamic marks URL: ${marksUrl}`);
    } else {
      console.log(`[CUIMS] Warning: Could not find dynamic marks link, falling back to default.`);
    }
  }

  const resp = await session.get(marksUrl);

  if (resp.status !== 200 || resp.data.length < 500) {
    return { sessions: [], data: {} };
  }

  const $ = cheerio.load(resp.data);
  const selectTag = $(
    'select[name="ctl00$ContentPlaceHolder1$wucStudentMarksView$ddlCAndPSession"]'
  );

  if (!selectTag.length) return { sessions: [], data: {} };

  const sessions = [];
  selectTag.find('option').each((_, el) => {
    const opt = $(el);
    sessions.push({
      value: opt.attr('value'),
      name: opt.text().trim(),
      isCurrent: opt.attr('selected') !== undefined,
    });
  });

  // Fetch marks for each session
  const marksData = {};
  for (const sess of sessions) {
    try {
      // Re-fetch the marks page to get fresh VIEWSTATE
      const freshResp = await session.get(marksUrl);
      const $fresh = cheerio.load(freshResp.data);

      const formData = {
        'ctl00$ContentPlaceHolder1$wucStudentMarksView$ddlCAndPSession':
          sess.value,
      };
      const vs = $fresh('input[name="__VIEWSTATE"]').val();
      const ev = $fresh('input[name="__EVENTVALIDATION"]').val();
      if (vs) formData.__VIEWSTATE = vs;
      if (ev) formData.__EVENTVALIDATION = ev;

      const marksResp = await session.postForm(marksUrl, formData);
      const $marks = cheerio.load(marksResp.data);
      const accordion = $marks('#accordion');

      if (!accordion.length) {
        marksData[sess.value] = [];
        continue;
      }

      const subjectNames = [];
      accordion.find('h3').each((_, el) => {
        subjectNames.push($marks(el).text().trim());
      });

      const divs = accordion.children('div');
      const subjects = [];

      for (let i = 0; i < Math.min(subjectNames.length, divs.length); i++) {
        const marks = [];
        $marks(divs[i])
          .find('tbody tr')
          .each((_, tr) => {
            const tds = $marks(tr).find('td');
            if (tds.length >= 3) {
              marks.push({
                element: $marks(tds[0]).text().trim(),
                total: $marks(tds[1]).text().trim(),
                obtained: $marks(tds[2]).text().trim(),
              });
            }
          });
        subjects.push({ name: subjectNames[i], marks });
      }

      marksData[sess.value] = subjects;
    } catch {
      marksData[sess.value] = [];
    }
  }

  return { sessions, data: marksData };
}

/**
 * Fetch timetable.
 */
async function getTimetable(session) {
  const ttHtml = await session.get(BASE_URL + '/frmMyTimeTable.aspx');
  const tt$ = cheerio.load(ttHtml.data);
  
  let ttTable = tt$('#grdMain');
  let loaded$ = tt$;

  if (!ttTable.length) {
    const ttVs = tt$('input[name="__VIEWSTATE"]').val();
    if (ttVs) {
      const postData = {
        __VIEWSTATE: ttVs,
        __EVENTTARGET: 'ctl00$ContentPlaceHolder1$ReportViewer1$ctl09$Reserved_AsyncLoadTarget',
      };
      const ttRes = await session.postForm(BASE_URL + '/frmMyTimeTable.aspx', postData);
      loaded$ = cheerio.load(ttRes.data);
      ttTable = loaded$('#grdMain');
    }
  }

  if (!ttTable.length) return null;

  const mappingTable = loaded$('#ContentPlaceHolder1_gvMyTimeTableDetails');

  // Build course code → name mapping
  const courseCodes = {};
  if (mappingTable.length) {
    mappingTable.find('tr').each((_, row) => {
      const tds = loaded$(row).find('td');
      if (tds.length > 1) {
        const code = loaded$(tds[0]).text().trim();
        const name = loaded$(tds[1]).text().trim();
        courseCodes[code] = name;
      }
    });
  }

  // Parse timetable grid
  const rows = ttTable.find('tr');
  const headers = [];
  rows
    .first()
    .find('th')
    .each((_, th) => headers.push(loaded$(th).text().trim()));

  const days = headers.slice(1); // first column is time slot
  const timetable = {};

  rows.slice(1).each((_, row) => {
    const tds = loaded$(row).find('td');
    const timeSlot = loaded$(tds[0]).text().trim();

    tds.slice(1).each((dayIdx, td) => {
      const cellText = loaded$(td).text().trim();
      const day = days[dayIdx];
      if (!day) return;

      if (!timetable[day]) timetable[day] = {};
      timetable[day][timeSlot] = cellText || null;
    });
  });

  return { schedule: timetable, courseCodes, days };
}

/**
 * Fetch ALL CUIMS data in one go (used after login).
 */
async function fetchAllData(session) {
  // Phase 1: Fetch profile and attendance in parallel
  const [profile, attendanceResult] = await Promise.all([
    getProfile(session).catch(() => ({ name: 'Unknown' })),
    getAttendance(session).catch((err) => {
      console.log('[CUIMS] getAttendance failed:', err.message);
      return { subjects: [], sessionId: null, reportId: null, error: err.code || 'FETCH_FAILED' };
    }),
  ]);

  // Phase 2: Fetch marks and timetable in parallel
  const [marks, timetable] = await Promise.all([
    getMarksAllSessions(session).catch(() => ({ sessions: [], data: {} })),
    getTimetable(session).catch(() => null),
  ]);

  return {
    profile,
    attendance: attendanceResult,
    marks,
    timetable,
  };
}

module.exports = {
  login,
  getProfile,
  getAttendance,
  getFullAttendance,
  getMarksAllSessions,
  getTimetable,
  fetchAllData,
};
