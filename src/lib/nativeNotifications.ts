import { OFFLINE_NOTIFICATIONS } from '../data/offlineNotifications';
import { parseMatchDateTime } from './dateUtils';
import type { Tournament } from '../types/domain';

interface CapacitorLocalNotifPlugin {
  requestPermissions?: () => Promise<{ display?: string }>;
  checkPermissions?: () => Promise<{ display?: string }>;
  schedule?: (options: { notifications: Array<Record<string, unknown>> }) => Promise<unknown>;
  cancel?: (options: { notifications: Array<{ id: number }> }) => Promise<unknown>;
}

interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  Plugins?: {
    LocalNotifications?: CapacitorLocalNotifPlugin;
  };
}

function getNativeLocalNotifications(): CapacitorLocalNotifPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorBridge }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.LocalNotifications ?? null;
}

export function isNativeAndroidApp(): boolean {
  return getNativeLocalNotifications() !== null;
}

const NATIVE_DAILY_IDS = OFFLINE_NOTIFICATIONS.map((_, idx) => 1001 + idx);

/**
 * Schedules all 30 Hinglish notifications natively inside the Android APK
 * so they trigger at their staggered daily hours even when the app is closed.
 * No-op on standard web browsers.
 */
export async function syncNativeDailyNotifications(enabled: boolean): Promise<boolean> {
  const plugin = getNativeLocalNotifications();
  if (!plugin?.schedule || !plugin?.cancel) return false;

  try {
    // Always clear previous daily batch before re-scheduling or disabling
    await plugin.cancel({
      notifications: NATIVE_DAILY_IDS.map((id) => ({ id })),
    });

    if (!enabled) return true;

    const perms = plugin.checkPermissions
      ? await plugin.checkPermissions()
      : { display: 'prompt' };
    if (perms.display !== 'granted' && plugin.requestPermissions) {
      const req = await plugin.requestPermissions();
      if (req.display !== 'granted') return false;
    }

    const notifications = OFFLINE_NOTIFICATIONS.map((item, idx) => ({
      id: 1001 + idx,
      title: item.title,
      body: item.body,
      schedule: {
        on: {
          hour: item.preferredHour,
          minute: item.preferredMinute,
        },
        repeats: true,
        allowWhileIdle: true,
      },
      extra: {
        url: item.targetPath,
      },
    }));

    await plugin.schedule({ notifications });
    return true;
  } catch {
    return false;
  }
}

/**
 * Schedules a native 15-minute reminder before a booked match starts on Android APK.
 * No-op on standard web browsers.
 */
export async function scheduleNativeMatchReminder(
  tournament: Tournament,
  slotNumber: number
): Promise<void> {
  const plugin = getNativeLocalNotifications();
  if (!plugin?.schedule) return;

  const target = parseMatchDateTime(tournament.date, tournament.time);
  if (!target) return;

  const remindAt = new Date(target.getTime() - 15 * 60 * 1000);
  if (remindAt.getTime() <= Date.now()) return;

  let numericId = 5000;
  for (let i = 0; i < tournament.id.length; i += 1) {
    numericId = (numericId + tournament.id.charCodeAt(i) * (i + 1)) % 900000;
  }

  try {
    await plugin.schedule({
      notifications: [
        {
          id: 5000 + numericId,
          title: 'Match shuru hone wala hai!',
          body: `${tournament.title} (Slot #${slotNumber}) 15 min mein start hoga!`,
          schedule: {
            at: remindAt,
            allowWhileIdle: true,
          },
          extra: {
            url: '/matches',
          },
        },
      ],
    });
  } catch {
    // Ignore native scheduling failures gracefully
  }
}
