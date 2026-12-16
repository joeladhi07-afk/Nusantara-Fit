import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { Button, Card, Chip, H2, Muted, Screen } from '../components/ui';
import { notify } from '../lib/dialog';
import { NOTIF_SUPPORTED, requestNotificationPermission, sendTestNotification, syncReminders } from '../lib/notifications';
import { parseTime, planReminders, type PlannedReminder } from '../lib/reminders';
import { useStore } from '../store';
import { colors } from '../theme';
import type { ReminderSettings } from '../types';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const pad = (n: number) => String(n).padStart(2, '0');

function shiftTime(hhmm: string, minutes: number): string {
  const t = parseTime(hhmm) ?? { hour: 7, minute: 0 };
  const total = (((t.hour * 60 + t.minute + minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function TimeStepper({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const btn = (text: string, delta: number) => (
    <Pressable
      accessibilityLabel={`${label} ${delta > 0 ? 'tambah' : 'kurangi'} 15 menit`}
      onPress={() => onChange(shiftTime(value, delta))}
      hitSlop={6}
      style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primaryDark }}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ flex: 1, color: colors.text }}>{label}</Text>
      {btn('−', -15)}
      <Text style={{ width: 58, textAlign: 'center', fontSize: 17, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] }}>{value.replace(':', '.')}</Text>
      {btn('+', 15)}
    </View>
  );
}

function Section({
  title,
  on,
  onToggle,
  disabled,
  children,
}: {
  title: string;
  on: boolean;
  onToggle: (v: boolean) => void;
  disabled?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Card style={{ opacity: disabled ? 0.55 : 1 }}>
      <H2
        right={
          <Switch
            value={on}
            onValueChange={onToggle}
            disabled={disabled}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#fff"
            accessibilityLabel={title}
          />
        }
      >
        {title}
      </H2>
      {on && children}
    </Card>
  );
}

function describe(p: PlannedReminder): string {
  const t = p.trigger;
  if (t.kind === 'daily') return `Setiap hari ${pad(t.hour)}.${pad(t.minute)}`;
  if (t.kind === 'weekly') return `Setiap ${['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][t.weekday - 1]} ${pad(t.hour)}.${pad(t.minute)}`;
  return t.date.toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function RemindersScreen() {
  const state = useStore();
  const r = state.reminders;
  const setReminders = state.setReminders;
  const [busy, setBusy] = useState(false);

  const plan = useMemo(
    () => planReminders({ ...state, reminders: { ...r, enabled: true } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r, state.foodLog, state.workouts, state.activeProgram, state.ramadan, state.lastBackupAt],
  );
  const upcoming = [...plan].sort((a, b) => {
    const at = (p: PlannedReminder) => (p.trigger.kind === 'date' ? p.trigger.date.getTime() : Number.MAX_SAFE_INTEGER);
    return at(a) - at(b);
  });

  const patch = <K extends keyof ReminderSettings>(key: K, value: Partial<ReminderSettings[K]> | ReminderSettings[K]) =>
    setReminders({ [key]: typeof value === 'object' ? { ...(r[key] as object), ...value } : value } as Partial<ReminderSettings>);

  const toggleMaster = async (on: boolean) => {
    if (!on) return setReminders({ enabled: false });
    if (!NOTIF_SUPPORTED) {
      setReminders({ enabled: true });
      return notify('Hanya di HP', 'Pengingat muncul sebagai notifikasi di HP Android/iPhone. Di versi web, kamu bisa mengatur dan melihat jadwalnya saja.');
    }
    setBusy(true);
    try {
      const res = await requestNotificationPermission();
      if (res !== 'granted') {
        return notify(
          'Izin notifikasi ditolak',
          'Buka Pengaturan HP → Aplikasi → (Expo Go / NusantaraFit) → Notifikasi, lalu izinkan. Setelah itu aktifkan lagi di sini.',
        );
      }
      setReminders({ enabled: true });
      const n = await syncReminders();
      notify('Pengingat aktif 🔔', `${n} pengingat terjadwal untuk beberapa hari ke depan. Jadwal disusun ulang otomatis setiap kamu membuka aplikasi.`);
    } finally {
      setBusy(false);
    }
  };

  const hasProgram = !!state.activeProgram;
  const ramadanNote = state.ramadan.enabled
    ? 'Berjalan selama perkiraan periode Ramadan. Saat puasa, pengingat makan siang & minum siang otomatis dimatikan.'
    : 'Aktifkan Mode Puasa di Profil agar pengingat ini berjalan saat Ramadan.';

  return (
    <Screen>
      <Card style={{ backgroundColor: r.enabled ? colors.primarySoft : colors.card }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 30 }}>🔔</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Pengingat {r.enabled ? 'aktif' : 'nonaktif'}</Text>
            <Muted>{r.enabled ? `${plan.length} pengingat dalam 7 hari ke depan` : 'Bantu konsisten tanpa harus ingat sendiri.'}</Muted>
          </View>
          <Switch
            value={r.enabled}
            onValueChange={toggleMaster}
            disabled={busy}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#fff"
            accessibilityLabel="Aktifkan pengingat"
          />
        </View>
        <Muted>
          Pengingat makan hanya muncul bila waktu makan itu belum kamu catat, dan pengingat latihan hanya di hari latihan yang belum dikerjakan — jadi tidak
          mengganggu.
        </Muted>
        {r.enabled && NOTIF_SUPPORTED && <Button title="Kirim notifikasi uji" variant="outline" onPress={() => sendTestNotification().catch((e) => notify('Gagal', String(e)))} />}
        {!NOTIF_SUPPORTED && <Muted style={{ color: colors.accent }}>Notifikasi hanya muncul di aplikasi HP, bukan di versi web.</Muted>}
      </Card>

      <View style={{ gap: 12, opacity: r.enabled ? 1 : 0.6 }}>
        <Section title="🍽️ Catat makan" on={r.meals.on} onToggle={(v) => patch('meals', { on: v })}>
          <TimeStepper label="Sarapan" value={r.meals.sarapan} onChange={(v) => patch('meals', { sarapan: v })} />
          <TimeStepper label="Makan siang" value={r.meals.makan_siang} onChange={(v) => patch('meals', { makan_siang: v })} />
          <TimeStepper label="Makan malam" value={r.meals.makan_malam} onChange={(v) => patch('meals', { makan_malam: v })} />
        </Section>

        <Section title="💧 Minum air" on={r.water.on} onToggle={(v) => patch('water', { on: v })}>
          <TimeStepper label="Mulai" value={r.water.start} onChange={(v) => patch('water', { start: v })} />
          <TimeStepper label="Selesai" value={r.water.end} onChange={(v) => patch('water', { end: v })} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={{ color: colors.text }}>Setiap</Text>
            {[1, 2, 3].map((h) => (
              <Chip key={h} label={`${h} jam`} active={r.water.everyHours === h} onPress={() => patch('water', { everyHours: h })} />
            ))}
          </View>
        </Section>

        <Section title="🏋️ Jadwal latihan" on={r.workout.on} onToggle={(v) => patch('workout', { on: v })}>
          <TimeStepper label="Jam latihan" value={r.workout.time} onChange={(v) => patch('workout', { time: v })} />
          {!hasProgram && (
            <Pressable onPress={() => router.push('/olahraga')}>
              <Muted style={{ color: colors.accent }}>Belum ada program aktif — pilih program di tab Olahraga agar pengingat ini berjalan ›</Muted>
            </Pressable>
          )}
        </Section>

        <Section title="⚖️ Timbang mingguan" on={r.weigh.on} onToggle={(v) => patch('weigh', { on: v })}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {WEEKDAYS.map((d, i) => (
              <Chip key={d} label={d} active={r.weigh.weekday === i + 1} onPress={() => patch('weigh', { weekday: i + 1 })} />
            ))}
          </View>
          <TimeStepper label="Jam" value={r.weigh.time} onChange={(v) => patch('weigh', { time: v })} />
        </Section>

        <Section title="🌙 Sahur & berbuka" on={r.ramadan.on} onToggle={(v) => patch('ramadan', { on: v })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={{ color: colors.text }}>Bangunkan sahur</Text>
            {[30, 45, 60, 90].map((m) => (
              <Chip key={m} label={`${m} mnt`} active={r.ramadan.sahurMinutesBefore === m} onPress={() => patch('ramadan', { sahurMinutesBefore: m })} />
            ))}
            <Text style={{ color: colors.text }}>sebelum imsak</Text>
          </View>
          <Muted>{ramadanNote}</Muted>
        </Section>

        <Section title="💾 Ingatkan cadangan data" on={r.backup} onToggle={(v) => setReminders({ backup: v })}>
          <Muted>Muncul setiap Minggu 19.00 bila sudah lebih dari 30 hari belum mencadangkan.</Muted>
        </Section>
      </View>

      {r.enabled && upcoming.length > 0 && (
        <Card>
          <H2>🗓️ Jadwal berikutnya</H2>
          {upcoming.slice(0, 8).map((p) => (
            <View key={p.id} style={{ flexDirection: 'row', gap: 8 }}>
              <Text style={{ width: 128, color: colors.muted, fontSize: 13 }}>{describe(p)}</Text>
              <Text style={{ flex: 1, color: colors.text, fontSize: 13 }}>{p.title}</Text>
            </View>
          ))}
          {upcoming.length > 8 && <Muted>+{upcoming.length - 8} lainnya</Muted>}
        </Card>
      )}
      <Muted style={{ textAlign: 'center' }}>Waktu notifikasi bisa bergeser beberapa menit karena penghematan baterai HP. Jadwal imsak & berbuka tetap cek di Beranda.</Muted>
    </Screen>
  );
}
