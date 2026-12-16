// Menyusun daftar pengingat dari pengaturan & data pengguna. Fungsi murni (tanpa expo-notifications) agar mudah diuji.
import { getProgram } from './workout';
import { addDays, dayOfWeek, todayKey } from './calc';
import { getCity, prayerTimes, ramadanStatus } from './ramadan';
import type { ActiveProgram } from '../store';
import type { FoodLogEntry, MealType, RamadanSettings, ReminderSettings, WorkoutLogEntry } from '../types';

export type PlannedTrigger =
  | { kind: 'date'; date: Date }
  | { kind: 'daily'; hour: number; minute: number }
  | { kind: 'weekly'; weekday: number; hour: number; minute: number }; // weekday 1 = Minggu (aturan expo)

export interface PlannedReminder {
  id: string;
  title: string;
  body: string;
  url?: string; // layar yang dibuka saat notifikasi diketuk
  trigger: PlannedTrigger;
}

export interface ReminderInput {
  reminders: ReminderSettings;
  foodLog: FoodLogEntry[];
  workouts: WorkoutLogEntry[];
  activeProgram: ActiveProgram | null;
  ramadan: RamadanSettings;
  lastBackupAt: string | null;
}

const HORIZON_DAYS = 7; // pengingat bertanggal dijadwalkan 7 hari ke depan, disusun ulang setiap aplikasi dibuka
export const MAX_SCHEDULED = 60; // iOS membatasi 64 notifikasi terjadwal

export function parseTime(hhmm: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

/** Tanggal "YYYY-MM-DD" + jam lokal HP → Date. */
function at(dateKey: string, hhmm: string): Date | null {
  const t = parseTime(hhmm);
  if (!t) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, t.hour, t.minute);
}

/** Senin=1..Minggu=7 (aplikasi) → Minggu=1..Sabtu=7 (expo-notifications). */
export const toExpoWeekday = (appWeekday: number) => (appWeekday % 7) + 1;

const MEAL_TEXT: Record<Exclude<MealType, 'camilan'>, { label: string; emoji: string }> = {
  sarapan: { label: 'sarapan', emoji: '🍳' },
  makan_siang: { label: 'makan siang', emoji: '🍛' },
  makan_malam: { label: 'makan malam', emoji: '🍲' },
};

export function planReminders(input: ReminderInput, now = new Date()): PlannedReminder[] {
  const r = input.reminders;
  if (!r.enabled) return [];
  const out: PlannedReminder[] = [];
  const today = todayKey(now);
  const days = Array.from({ length: HORIZON_DAYS }, (_, i) => addDays(today, i));
  const future = (d: Date | null): d is Date => !!d && d.getTime() > now.getTime() + 30_000;

  // Ramadan dianggap aktif per tanggal bila mode puasa menyala & tanggal itu masuk perkiraan periode Ramadan
  const fasting = (dateKey: string) => input.ramadan.enabled && ramadanStatus(dateKey)?.phase === 'berlangsung';
  const anyFasting = days.some(fasting);

  // 1. Catat makan — hanya bila waktu makan itu belum dicatat (pintar, tidak mengganggu)
  if (r.meals.on) {
    for (const date of days) {
      if (fasting(date)) continue;
      for (const meal of ['sarapan', 'makan_siang', 'makan_malam'] as const) {
        if (input.foodLog.some((f) => f.date === date && f.meal === meal)) continue;
        const when = at(date, r.meals[meal]);
        if (!future(when)) continue;
        const t = MEAL_TEXT[meal];
        out.push({
          id: `makan-${meal}-${date}`,
          title: `${t.emoji} Sudah ${t.label}?`,
          body: `Catat ${t.label}mu sekarang selagi ingat — cukup beberapa ketukan.`,
          url: `/tambah-makanan?meal=${meal}&date=${date}`,
          trigger: { kind: 'date', date: when },
        });
      }
    }
  }

  // 2. Minum air — harian berulang dari jam mulai sampai jam selesai (dilewati selama Ramadan)
  if (r.water.on && !anyFasting) {
    const start = parseTime(r.water.start);
    const end = parseTime(r.water.end);
    const step = Math.max(1, Math.min(4, Math.round(r.water.everyHours)));
    if (start && end) {
      for (let h = start.hour; h * 60 + start.minute <= end.hour * 60 + end.minute; h += step) {
        out.push({
          id: `air-${h}`,
          title: '💧 Waktunya minum air',
          body: 'Segelas air putih dulu, yuk. Catat di Jurnal supaya target harianmu terpantau.',
          url: '/jurnal',
          trigger: { kind: 'daily', hour: h, minute: start.minute },
        });
      }
    }
  }

  // 3. Latihan — hanya di hari latihan program aktif yang belum dikerjakan
  const program = input.activeProgram ? getProgram(input.activeProgram.programId) : undefined;
  if (r.workout.on && program && input.activeProgram) {
    const endDate = addDays(input.activeProgram.startDate, program.durationWeeks * 7);
    for (const date of days) {
      if (date < input.activeProgram.startDate || date >= endDate) continue;
      const day = program.schedule.find((d) => d.dayOfWeek === dayOfWeek(date));
      if (!day || day.isRest) continue;
      if (input.workouts.some((w) => w.date === date)) continue;
      const when = at(date, r.workout.time);
      if (!future(when)) continue;
      out.push({
        id: `latihan-${date}`,
        title: `🏋️ Jadwal latihan: ${day.title}`,
        body: `${program.emoji} ${program.name} menunggumu. Mulai pelan-pelan, yang penting konsisten.`,
        url: '/latihan',
        trigger: { kind: 'date', date: when },
      });
    }
  }

  // 4. Timbang berat — mingguan
  if (r.weigh.on) {
    const t = parseTime(r.weigh.time);
    if (t) {
      out.push({
        id: 'timbang',
        title: '⚖️ Waktunya timbang mingguan',
        body: 'Timbang pagi hari setelah buang air & sebelum makan, lalu catat di Jurnal.',
        url: '/jurnal',
        trigger: { kind: 'weekly', weekday: toExpoWeekday(r.weigh.weekday), ...t },
      });
    }
  }

  // 5. Ramadan — sahur, berbuka, minum malam (pola 2-4-2), mengikuti jadwal kota
  if (r.ramadan.on && anyFasting) {
    const city = getCity(input.ramadan.cityId);
    for (const date of days) {
      if (!fasting(date)) continue;
      const pt = prayerTimes(date, city);
      const sahur = new Date(pt.imsak.getTime() - r.ramadan.sahurMinutesBefore * 60000);
      if (future(sahur)) {
        out.push({
          id: `sahur-${date}`,
          title: '🌙 Waktunya sahur',
          body: `Imsak sekitar ${r.ramadan.sahurMinutesBefore} menit lagi. Pilih karbohidrat kompleks + protein, dan minum 2 gelas air.`,
          url: `/tambah-makanan?meal=sarapan&date=${date}`,
          trigger: { kind: 'date', date: sahur },
        });
      }
      if (future(pt.maghrib)) {
        out.push({
          id: `berbuka-${date}`,
          title: '🌇 Selamat berbuka puasa',
          body: 'Awali dengan air putih & 3 butir kurma, beri jeda 10–15 menit sebelum makan berat.',
          url: `/tambah-makanan?meal=makan_malam&date=${date}`,
          trigger: { kind: 'date', date: pt.maghrib },
        });
      }
      const water = new Date(pt.isya.getTime() + 90 * 60000);
      if (future(water)) {
        out.push({
          id: `air-malam-${date}`,
          title: '💧 Cukupkan minum malam ini',
          body: 'Pola 2-4-2: sudah 4 gelas sejak berbuka? Tubuh butuh cadangan cairan untuk puasa besok.',
          url: '/jurnal',
          trigger: { kind: 'date', date: water },
        });
      }
    }
  }

  // 6. Cadangan data — mingguan (Minggu 19.00) selama sudah > 30 hari / belum pernah dan sudah ada catatan
  if (r.backup) {
    const loggedDays = new Set(input.foodLog.map((f) => f.date)).size;
    const overdue = input.lastBackupAt ? now.getTime() - Date.parse(input.lastBackupAt) > 30 * 86400000 : loggedDays >= 3;
    if (overdue) {
      out.push({
        id: 'cadangan',
        title: '💾 Amankan catatanmu',
        body: 'Sudah lama belum mencadangkan data. Simpan cadangan ke WhatsApp/Drive agar tidak hilang saat ganti HP.',
        url: '/profil',
        trigger: { kind: 'weekly', weekday: 1, hour: 19, minute: 0 },
      });
    }
  }

  // batas jumlah: yang berulang dulu, lalu yang bertanggal paling dekat
  const rank = (p: PlannedReminder) => (p.trigger.kind === 'date' ? p.trigger.date.getTime() : 0);
  return out.sort((a, b) => rank(a) - rank(b)).slice(0, MAX_SCHEDULED);
}
