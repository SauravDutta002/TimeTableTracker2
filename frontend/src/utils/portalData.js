import { diffCuimsData } from './diffing';

// Never replace the last good data with an empty fetch; keep showing the previous attendance.
const hasAttendance = (data) => !!(data && data.attendance && data.attendance.subjects && data.attendance.subjects.length > 0);

// The portal often leaves a section empty; keep the last good one instead of blanking it.
export function keepOldSections(oldData, newData) {
  if (!hasAttendance(newData) && hasAttendance(oldData)) newData.attendance = oldData.attendance;
  if (!newData.attendance?.fullAttendance && oldData?.attendance?.fullAttendance) newData.attendance.fullAttendance = oldData.attendance.fullAttendance;
  if (!newData.marks?.sessions?.length && oldData?.marks?.sessions?.length) newData.marks = oldData.marks;
  else if (oldData?.marks) {
    // Keep sessions the portal left out or sent empty this time
    for (const session of oldData.marks.sessions) {
      const old = oldData.marks.data?.[session.value];
      if (!old?.length || newData.marks.data[session.value]?.length) continue;
      newData.marks.data[session.value] = old;
      if (!newData.marks.sessions.some((s) => s.value === session.value)) newData.marks.sessions.push({ ...session, isCurrent: false });
    }
  }
  if (!newData.results?.semesters?.length && oldData?.results?.semesters?.length) newData.results = oldData.results;
}

export function notifyChanges(oldData, newData) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  diffCuimsData(oldData, newData).forEach((notif) => {
    const options = { body: notif.body, tag: notif.tag, icon: '/icons/logo-192.png' };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => registration.showNotification(notif.title, options))
        .catch(() => {});
    } else {
      new Notification(notif.title, options);
    }
  });
}

export const PORTAL_EMPTY = 'The university is limiting page loads for your account. Try again in 15 minutes';
// Page loads close together make the portal blank its menu, so space logins out.
const WAIT_AFTER_LOGIN_MS = 2 * 60 * 1000;
const WAIT_AFTER_REFUSAL_MS = 15 * 60 * 1000;

const stamp = (key) => localStorage.setItem(key, String(Date.now()));
export const updatedAt = (key) => Number(localStorage.getItem(key));
export const markAttendanceUpdated = () => stamp('cuims_updated_at');

/** Remember how a login went, so the next one isn't made too soon. False if something was missing. */
export function recordLogin(data) {
  const missing = !!data.incomplete || !!data.attendance?.error;
  localStorage.setItem('cuims_wait_until', String(Date.now() + (missing ? WAIT_AFTER_REFUSAL_MS : WAIT_AFTER_LOGIN_MS)));
  if (!data.attendance?.error) markAttendanceUpdated();
  if (!missing) stamp('cuims_marks_at');
  return !missing;
}

/** Whole minutes left before the next login is sensible. */
export const minutesToWait = () => Math.max(0, Math.ceil((updatedAt('cuims_wait_until') - Date.now()) / 60000));
