// Jembatan ke expo-notifications: izin, kanal Android, menjadwalkan ulang pengingat, dan membuka layar saat diketuk.
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useStore } from '../store';
import { planReminders, type PlannedReminder } from './reminders';

export const NOTIF_SUPPORTED = Platform.OS === 'android' || Platform.OS === 'ios';
const CHANNEL = 'pengingat';

if (NOTIF_SUPPORTED) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Pengingat NusantaraFit',
    description: 'Pengingat makan, minum, latihan, timbang, dan Ramadan',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 200, 150, 200],
    lightColor: '#059669',
  });
}

export type PermissionResult = 'granted' | 'denied' | 'unsupported';

/** Minta izin notifikasi (kanal Android dibuat dulu agar dialog izin muncul). */
export async function requestNotificationPermission(): Promise<PermissionResult> {
  if (!NOTIF_SUPPORTED) return 'unsupported';
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'denied';
  const res = await Notifications.requestPermissionsAsync();
  return res.granted ? 'granted' : 'denied';
}

function toTrigger(p: PlannedReminder): Notifications.NotificationTriggerInput {
  const t = p.trigger;
  const channelId = CHANNEL;
  if (t.kind === 'date') return { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.date, channelId };
  if (t.kind === 'daily') return { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.hour, minute: t.minute, channelId };
  return { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: t.weekday, hour: t.hour, minute: t.minute, channelId };
}

let syncing: Promise<number> | null = null;

/** Hapus semua jadwal lama lalu jadwalkan ulang sesuai pengaturan & data terbaru. Mengembalikan jumlah terjadwal. */
export async function syncReminders(): Promise<number> {
  if (!NOTIF_SUPPORTED) return 0;
  // hindari dua sinkronisasi berjalan bersamaan
  if (syncing) await syncing.catch(() => 0);
  syncing = (async () => {
    const s = useStore.getState();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!s.reminders.enabled) return 0;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return 0;
    await ensureChannel();
    const plan = planReminders(s);
    for (const p of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: p.id,
        content: { title: p.title, body: p.body, data: p.url ? { url: p.url } : {}, sound: true },
        trigger: toTrigger(p),
      });
    }
    return plan.length;
  })();
  try {
    return await syncing;
  } finally {
    syncing = null;
  }
}

/** Kirim satu notifikasi uji ±5 detik lagi. */
export async function sendTestNotification() {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: '✅ Pengingat aktif', body: 'Begini tampilan pengingat NusantaraFit. Ketuk untuk membuka Jurnal.', data: { url: '/jurnal' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}

function openFrom(response: Notifications.NotificationResponse | null) {
  const url = response?.notification.request.content.data?.url;
  if (typeof url === 'string' && url.startsWith('/')) router.push(url as never);
}

/**
 * Dipasang sekali di layout akar: menyusun ulang jadwal saat aplikasi dibuka & saat data terkait berubah,
 * serta membuka layar yang sesuai ketika notifikasi diketuk.
 */
export function useReminderSync() {
  useEffect(() => {
    if (!NOTIF_SUPPORTED) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void syncReminders().catch(() => {}), 1500);
    };
    schedule();
    const unsub = useStore.subscribe((s, prev) => {
      if (
        s.reminders !== prev.reminders ||
        s.foodLog !== prev.foodLog ||
        s.workouts !== prev.workouts ||
        s.activeProgram !== prev.activeProgram ||
        s.ramadan !== prev.ramadan ||
        s.lastBackupAt !== prev.lastBackupAt
      )
        schedule();
    });

    Notifications.getLastNotificationResponseAsync().then(openFrom).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(openFrom);
    return () => {
      clearTimeout(timer);
      unsub();
      sub.remove();
    };
  }, []);
}
