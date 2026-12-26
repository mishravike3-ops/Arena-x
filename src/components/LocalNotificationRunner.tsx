import { useEffect } from 'react';
import { usePlatform } from '../context/PlatformContext';
import { parseMatchDateTime } from '../lib/dateUtils';
import {
  getBrowserNotificationPermission,
  isLocalNotifEnabled,
  markMatchReminderSent,
  markRoomNotificationSent,
  pickNextFunNotification,
  requestLocalNotificationPermission,
  showBrowserNotification,
} from '../lib/localNotifications';
import {
  isNativeAndroidApp,
  scheduleNativeMatchReminder,
  syncNativeDailyNotifications,
} from '../lib/nativeNotifications';

const AUTO_PROMPTED_KEY = 'dosti_notif_prompted_v1';

export function LocalNotificationRunner() {
  const { currentUser, registrations, tournaments, notify } = usePlatform();

  // Schedule all 30 Hinglish notifications natively inside Android APK
  useEffect(() => {
    if (!isNativeAndroidApp()) return;
    void syncNativeDailyNotifications(isLocalNotifEnabled());
  }, [currentUser]);

  // Schedule native 15-minute reminders for booked upcoming matches on Android APK
  useEffect(() => {
    if (!isNativeAndroidApp() || !currentUser) return;
    if (!(currentUser.notifications?.matchReminders ?? true)) return;
    registrations.forEach((reg) => {
      const match = tournaments.find((t) => t.id === reg.tournamentId);
      if (match && match.status === 'upcoming') {
        void scheduleNativeMatchReminder(match, reg.slotNumber);
      }
    });
  }, [currentUser, registrations, tournaments]);

  // Ask browser notification permission automatically once after login
  useEffect(() => {
    if (isNativeAndroidApp()) return;
    if (!currentUser) return;
    if (getBrowserNotificationPermission() !== 'default') return;
    try {
      if (window.localStorage.getItem(AUTO_PROMPTED_KEY) === '1') return;
      window.localStorage.setItem(AUTO_PROMPTED_KEY, '1');
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      void requestLocalNotificationPermission();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [currentUser]);

  useEffect(() => {
    const checkAndDispatch = () => {
      if (!isLocalNotifEnabled()) return;
      const perm = getBrowserNotificationPermission();
      const canUseBrowser = perm === 'granted';

      // 1. Room ID release alerts for booked upcoming matches
      if (currentUser && (currentUser.notifications?.roomRelease ?? true)) {
        registrations.forEach((reg) => {
          const match = tournaments.find((t) => t.id === reg.tournamentId);
          if (!match || !match.roomReleased || match.status === 'completed') return;
          if (!markRoomNotificationSent(match.id)) return;

          const title = 'Room ID Out!';
          const body = `${match.title} — Slot #${reg.slotNumber} ready! My Matches me check karo.`;
          if (canUseBrowser) {
            void showBrowserNotification(title, body, '/matches', `room-${match.id}`);
          } else {
            notify(`${title} ${body}`, 'info');
          }
        });
      }

      // 2. 15-minute reminders for booked upcoming matches (web fallback)
      if (!isNativeAndroidApp() && currentUser && (currentUser.notifications?.matchReminders ?? true)) {
        const nowMs = Date.now();
        registrations.forEach((reg) => {
          const match = tournaments.find((t) => t.id === reg.tournamentId);
          if (!match || match.status !== 'upcoming') return;
          const target = parseMatchDateTime(match.date, match.time);
          if (!target) return;
          const diffMin = (target.getTime() - nowMs) / 60000;
          if (diffMin > 0 && diffMin <= 15) {
            if (!markMatchReminderSent(match.id)) return;
            const title = 'Match shuru hone wala hai!';
            const body = `${match.title} ~${Math.max(1, Math.round(diffMin))} min mein start hoga. Ready ho jao!`;
            if (canUseBrowser) {
              void showBrowserNotification(title, body, '/matches', `rem-${match.id}`);
            } else {
              notify(`${title} ${body}`, 'info');
            }
          }
        });
      }

      // 3. Rotating fun Hinglish notification (web fallback)
      if (!isNativeAndroidApp() && canUseBrowser) {
        const nextFun = pickNextFunNotification(new Date(), false);
        if (nextFun) {
          void showBrowserNotification(
            nextFun.title,
            nextFun.body,
            nextFun.targetPath,
            `fun-${nextFun.id}`
          );
        }
      }
    };

    const initialTimer = window.setTimeout(checkAndDispatch, 10000);
    const interval = window.setInterval(checkAndDispatch, 60 * 1000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [currentUser, notify, registrations, tournaments]);

  return null;
}
