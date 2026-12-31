import { diffCuimsData } from './diffing';

// Never replace the last good data with an empty fetch; keep showing the previous attendance.
const hasAttendance = (data) => !!(data && data.attendance && data.attendance.subjects && data.attendance.subjects.length > 0);

// The portal often leaves a section empty; keep the last good one instead of blanking it.
export function keepOldSections(oldData, newData) {
  if (!hasAttendance(newData) && hasAttendance(oldData)) newData.attendance = oldData.attendance;
  if (!newData.attendance?.fullAttendance && oldData?.attendance?.fullAttendance) newData.attendance.fullAttendance = oldData.attendance.fullAttendance;
  if (!newData.marks?.sessions?.length && oldData?.marks?.sessions?.length) newData.marks = oldData.marks;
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

export const PORTAL_EMPTY = 'The university sent a blank page. Log out of its website, wait 15 minutes, then update';
// Quick repeat logins mostly get a blank page back, and risk the account.
const WAIT_AFTER_UPDATE_MS = 2 * 60 * 1000;
const WAIT_AFTER_EMPTY_MS = 10 * 60 * 1000;

/** Remember how a login went, so the next one isn't made too soon. False if the portal sent nothing. */
export function recordLogin(data) {
  const empty = !!data.attendance?.error;
  localStorage.setItem('cuims_wait_until', String(Date.now() + (empty ? WAIT_AFTER_EMPTY_MS : WAIT_AFTER_UPDATE_MS)));
  if (!empty) localStorage.setItem('cuims_updated_at', String(Date.now()));
  return !empty;
}

/** Whole minutes left before the next login is sensible. */
export const minutesToWait = () => Math.max(0, Math.ceil((Number(localStorage.getItem('cuims_wait_until')) - Date.now()) / 60000));
