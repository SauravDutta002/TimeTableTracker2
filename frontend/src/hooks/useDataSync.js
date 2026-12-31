import { useEffect, useCallback, useRef } from 'react';
import { API_BASE_URL } from '../config';
import { diffCuimsData } from '../utils/diffing';

// Never replace the last good data with an empty fetch; keep showing the previous attendance.
const hasAttendance = (data) => !!(data && data.attendance && data.attendance.subjects && data.attendance.subjects.length > 0);

// The portal often returns no marks or results; keep the last ones instead of blanking the page.
function keepOldMarks(oldData, newData) {
  if (!newData.marks?.sessions?.length && oldData?.marks?.sessions?.length) newData.marks = oldData.marks;
  if (!newData.results?.semesters?.length && oldData?.results?.semesters?.length) newData.results = oldData.results;
}

function notifyChanges(oldData, newData) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  diffCuimsData(oldData, newData).forEach((notif) => {
    const options = { body: notif.body, tag: notif.tag, icon: '/icons/icon-192.png' };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => registration.showNotification(notif.title, options))
        .catch(() => {});
    } else {
      new Notification(notif.title, options);
    }
  });
}

// Switching apps for a moment isn't a new visit; a fresh launch always checks.
const RECHECK_AFTER_MS = 5 * 60 * 1000;
// After a failed auto-login, wait before trying again so the account isn't hammered.
const LOGIN_COOLDOWN_MS = 10 * 60 * 1000;

/**
 * Hook to automatically sync data from the backend and trigger notifications.
 */
export default function useDataSync(cuimsToken, cuimsData, setCuimsData, setCuimsToken, onUpdated, onError) {
  const isSyncing = useRef(false);
  const didInitialSync = useRef(false);
  const lastCheck = useRef(0);

  const syncData = useCallback(async () => {
    if (!cuimsToken) return;
    if (isSyncing.current) return;

    try {
      isSyncing.current = true;
      lastCheck.current = Date.now();
      const response = await fetch(`${API_BASE_URL}/api/refresh`, {
        method: 'GET',
        headers: {
          'x-session-token': cuimsToken,
        },
      });

      const result = await response.json();

      if (response.ok && result.success && hasAttendance(result.data)) {
        const newData = result.data;

        // Keep showing the previous day-wise dots until fresh ones are fetched
        const oldFull = cuimsData?.attendance?.fullAttendance;
        if (oldFull && newData.attendance) {
          newData.attendance.fullAttendance = oldFull;
          newData.attendance.fullStale = true;
        }

        keepOldMarks(cuimsData, newData);
        notifyChanges(cuimsData, newData);

        localStorage.setItem("cuims_data", JSON.stringify(newData));
        setCuimsData(newData);
        if (onUpdated) onUpdated();
      } else if (response.status === 401) {
        // Session expired, attempt auto-login if credentials exist
        const lastFail = Number(localStorage.getItem("cuims_login_failed_at")) || 0;
        if (Date.now() - lastFail < LOGIN_COOLDOWN_MS) {
          if (onError) onError('Showing saved data. Will retry in a few minutes');
          return;
        }
        const credsStr = localStorage.getItem("cuims_creds");
        if (credsStr) {
          try {
            const creds = JSON.parse(credsStr);
            const loginResp = await fetch(`${API_BASE_URL}/api/login`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ uid: creds.uid, password: creds.password })
            });
            const loginRes = await loginResp.json();
            if (loginResp.ok && loginRes.success) {
              console.log('[Sync] Auto-login successful');
              localStorage.removeItem("cuims_login_failed_at");
              localStorage.setItem("cuims_token", loginRes.token);
              if (!hasAttendance(loginRes.data)) {
                // Logged in, but no attendance came back: keep the last good data
                if (setCuimsToken) setCuimsToken(loginRes.token);
                if (onError) onError('Could not load attendance. Showing saved data');
                return;
              }
              keepOldMarks(cuimsData, loginRes.data);
              notifyChanges(cuimsData, loginRes.data);
              localStorage.setItem("cuims_data", JSON.stringify(loginRes.data));
              if (setCuimsToken) setCuimsToken(loginRes.token);
              setCuimsData(loginRes.data);
              if (onUpdated) onUpdated();
            } else if (loginRes.code === 'INCORRECT_CREDENTIALS') {
              // Never resubmit a rejected password; ask the user to sign in again
              localStorage.removeItem("cuims_creds");
              localStorage.removeItem("cuims_token");
              if (setCuimsToken) setCuimsToken(null);
              if (onError) onError('Saved password was rejected. Please sign in again');
            } else {
              localStorage.setItem("cuims_login_failed_at", String(Date.now()));
              if (onError) onError('University login failed. Showing saved data');
            }
          } catch (autoErr) {
            console.error('[Sync] Auto-login failed:', autoErr);
            localStorage.setItem("cuims_login_failed_at", String(Date.now()));
            if (onError) onError('University login failed. Showing saved data');
          }
        }
      } else if (onError) {
        onError('Could not update. Showing saved data');
      }
    } catch (err) {
      console.error('[Sync] Failed to refresh data:', err);
      if (onError) onError('Could not update. Showing saved data');
    } finally {
      isSyncing.current = false;
    }
  }, [cuimsToken, cuimsData, setCuimsData, setCuimsToken, onUpdated, onError]);

  // Removed the 5-minute interval to be extremely safe with university servers.
  // Data only syncs when you open the app or return to it (visibilitychange).

  // visibilitychange doesn't fire on a fresh launch, so sync once on mount.
  // A login made after mount already has fresh data, so it doesn't trigger this.
  useEffect(() => {
    if (didInitialSync.current) return;
    didInitialSync.current = true;
    syncData();
  }, [syncData]);

  // Sync when window becomes visible again
  useEffect(() => {
    if (!cuimsToken) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck.current > RECHECK_AFTER_MS) {
        syncData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [cuimsToken, syncData]);
}
