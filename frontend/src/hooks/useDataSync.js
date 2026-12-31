import { useCallback, useRef } from 'react';
import { API_BASE_URL } from '../config';
import { readJson, SERVER_DOWN } from '../utils/api';
import { diffCuimsData } from '../utils/diffing';

// Never replace the last good data with an empty fetch; keep showing the previous attendance.
const hasAttendance = (data) => !!(data && data.attendance && data.attendance.subjects && data.attendance.subjects.length > 0);

// The portal often leaves a section empty; keep the last good one instead of blanking it.
function keepOldSections(oldData, newData) {
  if (!hasAttendance(newData) && hasAttendance(oldData)) newData.attendance = oldData.attendance;
  if (!newData.attendance?.fullAttendance && oldData?.attendance?.fullAttendance) newData.attendance.fullAttendance = oldData.attendance.fullAttendance;
  if (!newData.marks?.sessions?.length && oldData?.marks?.sessions?.length) newData.marks = oldData.marks;
  if (!newData.results?.semesters?.length && oldData?.results?.semesters?.length) newData.results = oldData.results;
}

function notifyChanges(oldData, newData) {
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
const WAIT_AFTER_PROBLEM_MS = 10 * 60 * 1000;

const waitUntil = (ms) => localStorage.setItem('cuims_wait_until', String(Date.now() + ms));

/** Remember how a login went, so the next one isn't made too soon. */
export function recordLogin(data) {
  const empty = !!data.attendance?.error;
  waitUntil(empty ? WAIT_AFTER_PROBLEM_MS : WAIT_AFTER_UPDATE_MS);
  if (!empty) localStorage.setItem('cuims_updated_at', String(Date.now()));
  return !empty;
}

/**
 * Returns the function behind the Update button. Nothing else contacts the
 * university: opening the app only shows saved data. Each update is one login,
 * and the server logs out of the portal before it answers.
 */
export default function useDataSync(cuimsData, setCuimsData, setCuimsToken, onUpdated, onError) {
  const isSyncing = useRef(false);

  return useCallback(async () => {
    if (isSyncing.current) return;

    const wait = Number(localStorage.getItem('cuims_wait_until')) - Date.now();
    if (wait > 0) {
      const minutes = Math.ceil(wait / 60000);
      onError(`Please wait ${minutes} more minute${minutes === 1 ? '' : 's'} before updating again`);
      return;
    }

    const signInAgain = (message) => {
      localStorage.removeItem('cuims_creds');
      localStorage.removeItem('cuims_token');
      setCuimsToken(null);
      onError(message);
    };
    const creds = JSON.parse(localStorage.getItem('cuims_creds') || 'null');
    if (!creds) return signInAgain('Please sign in again to update');

    isSyncing.current = true;
    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creds),
      });
      const result = await readJson(response);

      if (response.ok && result.success) {
        const complete = recordLogin(result.data);
        keepOldSections(cuimsData, result.data);
        notifyChanges(cuimsData, result.data);
        localStorage.setItem('cuims_token', result.token);
        localStorage.setItem('cuims_data', JSON.stringify(result.data));
        setCuimsToken(result.token);
        setCuimsData(result.data);
        if (complete) onUpdated();
        else onError(PORTAL_EMPTY);
      } else if (result.code === 'INCORRECT_CREDENTIALS') {
        // Never resubmit a rejected password
        signInAgain('Saved password was rejected. Please sign in again');
      } else {
        waitUntil(WAIT_AFTER_PROBLEM_MS);
        onError('University login failed. Try again in 10 minutes');
      }
    } catch (err) {
      console.error('[Sync] Update failed:', err);
      onError(SERVER_DOWN);
    } finally {
      isSyncing.current = false;
    }
  }, [cuimsData, setCuimsData, setCuimsToken, onUpdated, onError]);
}
