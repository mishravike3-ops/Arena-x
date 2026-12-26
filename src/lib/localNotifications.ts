import {
  OFFLINE_NOTIFICATIONS,
  type NotificationTimeSlot,
  type OfflineNotificationTemplate,
} from '../data/offlineNotifications';
import { BRAND_NAME } from '../services/config';

const SENT_IDS_KEY = 'dosti_sent_fun_notifs_v1';
const LAST_SENT_AT_KEY = 'dosti_last_fun_notif_at_v1';
const MATCH_REMINDER_KEY = 'dosti_sent_match_rem_v1';
const ROOM_NOTIF_KEY = 'dosti_sent_room_notifs_v1';
const ENABLED_KEY = 'dosti_local_notifs_enabled_v1';

// Minimum gap between automatic fun reminders while app is open (45 minutes)
const FUN_INTERVAL_MS = 45 * 60 * 1000;

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function isLocalNotifEnabled(): boolean {
  try {
    return window.localStorage.getItem(ENABLED_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setLocalNotifEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage restrictions
  }
}

export async function requestLocalNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    setLocalNotifEnabled(true);
    return 'granted';
  }
  const result = await Notification.requestPermission();
  setLocalNotifEnabled(result === 'granted');
  return result;
}

export async function showBrowserNotification(
  title: string,
  body: string,
  url = '/tournaments',
  tag?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions = {
    body,
    icon: '/apple-touch-icon.png',
    badge: '/favicon-32x32.png',
    tag: tag || `dosti-${Date.now()}`,
    data: { url },
  };

  try {
    const notif = new Notification(title, options);
    notif.onclick = () => {
      window.focus();
      window.location.href = url;
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

function getCurrentTimeSlot(hour: number): NotificationTimeSlot {
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

function readStringArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(values.slice(-60)));
  } catch {
    // ignore storage errors
  }
}

/**
 * Picks the next unseen Hinglish notification matching the current time of day
 * (falls back to all unseen messages so all 30 cycle cleanly without repeating).
 */
export function pickNextFunNotification(
  now = new Date(),
  ignoreCooldown = false
): OfflineNotificationTemplate | null {
  try {
    if (!ignoreCooldown) {
      const lastSentRaw = Number(window.localStorage.getItem(LAST_SENT_AT_KEY) || '0');
      if (lastSentRaw > 0 && Date.now() - lastSentRaw < FUN_INTERVAL_MS) {
        return null;
      }
    }
  } catch {
    // ignore
  }

  const slot = getCurrentTimeSlot(now.getHours());
  let sentIds = readStringArray(SENT_IDS_KEY);
  if (sentIds.length >= OFFLINE_NOTIFICATIONS.length) {
    sentIds = [];
  }

  const slotUnseen = OFFLINE_NOTIFICATIONS.filter(
    (item) => item.slot === slot && !sentIds.includes(item.id)
  );
  const anyUnseen = OFFLINE_NOTIFICATIONS.filter((item) => !sentIds.includes(item.id));
  const pool = slotUnseen.length > 0 ? slotUnseen : anyUnseen;
  if (pool.length === 0) return null;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  writeStringArray(SENT_IDS_KEY, [...sentIds, picked.id]);
  try {
    window.localStorage.setItem(LAST_SENT_AT_KEY, String(Date.now()));
  } catch {
    // ignore
  }
  return picked;
}

export function markMatchReminderSent(id: string): boolean {
  const existing = readStringArray(MATCH_REMINDER_KEY);
  if (existing.includes(id)) return false;
  writeStringArray(MATCH_REMINDER_KEY, [...existing, id]);
  return true;
}

export function markRoomNotificationSent(id: string): boolean {
  const existing = readStringArray(ROOM_NOTIF_KEY);
  if (existing.includes(id)) return false;
  writeStringArray(ROOM_NOTIF_KEY, [...existing, id]);
  return true;
}

export function getSampleWelcomeNotification(): OfflineNotificationTemplate {
  return (
    pickNextFunNotification(new Date(), true) || {
      id: 'welcome',
      title: `${BRAND_NAME} ready!`,
      body: 'Aaj ka custom match miss mat karo — slots check karo!',
      slot: 'evening',
      preferredHour: 18,
      preferredMinute: 0,
      targetPath: '/tournaments',
    }
  );
}
