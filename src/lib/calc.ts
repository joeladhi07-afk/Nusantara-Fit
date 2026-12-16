import type { ActivityLevel, Profile } from '../types';

export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sangat_ringan: 1.2,
  ringan: 1.375,
  sedang: 1.55,
  aktif: 1.725,
  sangat_aktif: 1.9,
};

export const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  sangat_ringan: 'Sangat ringan (kerja duduk, jarang olahraga)',
  ringan: 'Ringan (olahraga 1–3x/minggu)',
  sedang: 'Sedang (olahraga 3–5x/minggu)',
  aktif: 'Aktif (olahraga 6–7x/minggu)',
  sangat_aktif: 'Sangat aktif (kerja fisik berat / atlet)',
};

export function bmi(p: Pick<Profile, 'weightKg' | 'heightCm'>): number {
  const m = p.heightCm / 100;
  return p.weightKg / (m * m);
}

/** Klasifikasi BMI untuk populasi Asia (WHO Asia-Pasifik, dipakai Kemenkes). */
export function bmiCategory(value: number): { label: string; color: string } {
  if (value < 18.5) return { label: 'Berat badan kurang', color: '#0EA5E9' };
  if (value < 23) return { label: 'Normal', color: '#10B981' };
  if (value < 25) return { label: 'Berat badan berlebih', color: '#F59E0B' };
  if (value < 30) return { label: 'Obesitas I', color: '#F97316' };
  return { label: 'Obesitas II', color: '#EF4444' };
}

/** BMR Mifflin-St Jeor. */
export function bmr(p: Profile): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.gender === 'pria' ? base + 5 : base - 161;
}

export function tdee(p: Profile): number {
  return bmr(p) * ACTIVITY_FACTOR[p.activity];
}

/** Target kalori harian. 1 kg lemak ≈ 7700 kkal. Batas bawah aman 1200 (wanita) / 1500 (pria). */
export function targetCalories(p: Profile): number {
  const t = tdee(p);
  const dailyDelta = (p.weeklyRateKg * 7700) / 7;
  let target = t;
  if (p.goal === 'turun') target = t - dailyDelta;
  if (p.goal === 'naik') target = t + dailyDelta;
  const floor = p.gender === 'pria' ? 1500 : 1200;
  return Math.round(Math.max(target, floor) / 10) * 10;
}

/** Target makro (gram): protein 1.6 g/kg saat diet, 1.2 g/kg saat jaga; lemak 25% kalori; sisanya karbo. */
export function macroTargets(p: Profile) {
  const kcal = targetCalories(p);
  const protein = Math.round(p.weightKg * (p.goal === 'jaga' ? 1.2 : 1.6));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { calories: kcal, protein, carbs, fat };
}

/** Target air minum (gelas 250 ml): ±30 ml/kg berat badan. */
export function waterTargetGlasses(p: Profile): number {
  return Math.max(8, Math.round((p.weightKg * 30) / 250));
}

/** Kalori terbakar = MET × berat (kg) × jam. */
export function caloriesBurned(met: number, weightKg: number, seconds: number): number {
  return met * weightKg * (seconds / 3600);
}

/** Obesitas sentral (Kemenkes): lingkar perut > 90 cm pria, > 80 cm wanita. */
export function waistStatus(cm: number, gender: Profile['gender']) {
  const limit = gender === 'pria' ? 90 : 80;
  return cm > limit
    ? { limit, ok: false, label: `Di atas batas sehat (${limit} cm) — risiko obesitas sentral`, color: '#F97316' }
    : { limit, ok: true, label: `Dalam batas sehat (≤ ${limit} cm)`, color: '#10B981' };
}

export function weeksToGoal(p: Profile): number | null {
  if (p.goal === 'jaga' || p.weeklyRateKg <= 0) return null;
  const diff = Math.abs(p.weightKg - p.targetWeightKg);
  return Math.ceil(diff / p.weeklyRateKg);
}

// ===== Format & tanggal =====

const nf = new Intl.NumberFormat('id-ID');
export const fmt = (n: number) => nf.format(Math.round(n));
export const rupiah = (n: number) => `Rp${nf.format(Math.round(n))}`;

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + n));
}

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function prettyDate(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

export function shortDate(key: string): string {
  const [, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** 1 = Senin … 7 = Minggu */
export function dayOfWeek(key: string): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const [y, m, d] = key.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay();
  return (js === 0 ? 7 : js) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
