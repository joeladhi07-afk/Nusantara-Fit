import type { ActivityLevel, Goal, HealthCondition, Profile } from '../types';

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

// ===== Pengaman kesehatan =====

export const CONDITION_LABEL: Record<HealthCondition, string> = {
  hamil: '🤰 Hamil',
  menyusui: '🤱 Menyusui',
  diabetes: '🩸 Diabetes',
  jantung: '❤️ Penyakit jantung / hipertensi',
  ginjal: '🫘 Penyakit ginjal',
  gangguan_makan: '🧠 Riwayat gangguan makan',
};

export interface SafetyNotice {
  level: 'stop' | 'warn' | 'info';
  title: string;
  text: string;
}

export interface Safety {
  goal: Goal; // tujuan yang benar-benar dipakai untuk perhitungan
  weeklyRateKg: number; // laju yang dipakai (sudah dibatasi)
  targetWeightKg: number; // target berat yang dipakai (tidak di bawah BMI 18,5)
  minHealthyKg: number; // berat pada BMI 18,5
  extraKcal: number; // tambahan kebutuhan hamil/menyusui
  proteinPerKg: number;
  calories: number; // target kalori final
  notices: SafetyNotice[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Menyesuaikan tujuan pengguna dengan batas aman:
 * - di bawah 18 tahun, BMI < 18,5, hamil, menyusui, atau riwayat gangguan makan → tidak ada defisit kalori
 * - target berat tidak boleh di bawah BMI 18,5; laju turun maks. 1% berat/minggu (0,5 kg bila BMI normal)
 * - batas bawah kalori 1200 (wanita) / 1500 (pria) hanya berlaku saat menurunkan berat
 * - hamil/menyusui: tambahan energi AKG 2019 (Permenkes 28/2019), nilai minimum
 */
export function healthSafety(p: Profile, opts: { ramadan?: boolean } = {}): Safety {
  const cond = new Set(p.conditions ?? []);
  const notices: SafetyNotice[] = [];
  const h = p.heightCm / 100;
  const minHealthyKg = round1(18.5 * h * h);
  const bmiNow = bmi(p);
  let goal: Goal = p.goal;
  let rate = goal === 'jaga' ? 0 : p.weeklyRateKg;
  let targetWeightKg = p.targetWeightKg;

  // 1. Kondisi yang tidak boleh defisit kalori
  const noDeficit: string[] = [];
  if (p.age < 18) noDeficit.push('usia di bawah 18 tahun (masih masa pertumbuhan)');
  if (bmiNow < 18.5) noDeficit.push(`BMI ${bmiNow.toFixed(1)} sudah tergolong kurus`);
  if (cond.has('hamil')) noDeficit.push('sedang hamil');
  if (cond.has('menyusui')) noDeficit.push('sedang menyusui');
  if (cond.has('gangguan_makan')) noDeficit.push('punya riwayat gangguan makan');
  if (goal === 'turun' && noDeficit.length) {
    goal = 'jaga';
    rate = 0;
    notices.push({
      level: 'stop',
      title: 'Program penurunan berat tidak diaktifkan',
      text: `Karena ${noDeficit.join(', ')}, NusantaraFit tidak memberi target defisit kalori. Target diatur untuk menjaga berat badan dengan makan bergizi seimbang dan aktif bergerak. Bila ingin menurunkan berat, lakukan dengan pendampingan dokter atau ahli gizi.`,
    });
  }

  if (cond.has('gangguan_makan')) {
    notices.push({
      level: 'stop',
      title: 'Jaga dirimu dulu',
      text: 'Menghitung kalori bisa memicu kembali pola makan tidak sehat. Pertimbangkan bercerita ke psikolog/psikiater atau tenaga kesehatan. Kamu boleh memakai aplikasi ini hanya untuk resep dan olahraga ringan.',
    });
  }

  // 2. Target berat & laju (hanya bila masih menurunkan berat)
  if (goal === 'turun') {
    if (targetWeightKg < minHealthyKg) {
      notices.push({
        level: 'warn',
        title: 'Target berat disesuaikan',
        text: `Target ${round1(targetWeightKg)} kg berada di bawah batas sehat untuk tinggimu (BMI 18,5 = ${minHealthyKg} kg). Target dipakai: ${minHealthyKg} kg.`,
      });
      targetWeightKg = minHealthyKg;
    }
    const maxRate = Math.min(bmiNow < 23 ? 0.5 : 1, p.weightKg * 0.01);
    const capped = Math.max(0.25, Math.floor(maxRate * 4) / 4);
    if (rate > capped) {
      notices.push({
        level: 'info',
        title: 'Laju penurunan diperlambat',
        text: `${String(rate).replace('.', ',')} kg/minggu terlalu cepat untuk berat & BMI-mu. Laju aman dipakai: ${String(capped).replace('.', ',')} kg/minggu (maks. ±1% berat badan per minggu).`,
      });
      rate = capped;
    }
  }
  if (goal === 'naik' && rate > 0.5) {
    notices.push({
      level: 'info',
      title: 'Laju kenaikan diperlambat',
      text: 'Kenaikan lebih dari 0,5 kg/minggu cenderung menambah lemak, bukan otot. Laju dipakai: 0,5 kg/minggu.',
    });
    rate = 0.5;
  }
  if (goal === 'naik' && bmiNow >= 25) {
    notices.push({
      level: 'warn',
      title: 'BMI sudah di atas normal',
      text: 'Menaikkan berat saat BMI ≥ 25 meningkatkan risiko kesehatan. Pastikan tujuannya menambah massa otot dengan latihan beban, dan konsultasikan dengan ahli gizi.',
    });
  }

  // 3. Hitung kalori
  const t = tdee(p);
  const extraKcal = cond.has('menyusui') ? 330 : cond.has('hamil') ? 180 : 0;
  let calories = t + extraKcal;
  if (goal === 'turun') {
    const floor = p.gender === 'pria' ? 1500 : 1200;
    const wanted = t - (rate * 7700) / 7;
    if (wanted < floor) {
      const real = Math.max(0, Math.floor((((t - floor) * 7) / 7700) * 100) / 100);
      notices.push({
        level: 'info',
        title: 'Batas minimum kalori',
        text: `Asupan tidak diturunkan di bawah ${floor} kkal agar kebutuhan gizi tetap terpenuhi. Laju penurunan sebenarnya ±${String(real).replace('.', ',')} kg/minggu — tambah aktivitas fisik untuk mempercepat.`,
      });
      rate = real;
    }
    calories = Math.max(wanted, floor);
  }
  if (goal === 'naik') calories = t + (rate * 7700) / 7;
  calories = Math.round(calories / 10) * 10;

  if (extraKcal) {
    notices.push({
      level: 'warn',
      title: cond.has('menyusui') ? 'Kebutuhan saat menyusui' : 'Kebutuhan saat hamil',
      text: cond.has('menyusui')
        ? 'Target sudah ditambah 330 kkal (AKG 2019, 6 bulan pertama; 6 bulan kedua +400 kkal). Perbanyak cairan dan ikuti anjuran bidan/dokter.'
        : 'Target sudah ditambah 180 kkal (AKG 2019, trimester 1; trimester 2–3 menjadi +300 kkal). Hindari olahraga telentang dan intensitas tinggi; ikuti anjuran bidan/dokter.',
    });
  }

  // 4. Kondisi medis lain
  let proteinPerKg = goal === 'jaga' ? 1.2 : 1.6;
  if (cond.has('ginjal')) {
    proteinPerKg = 0.8;
    notices.push({
      level: 'warn',
      title: 'Penyakit ginjal',
      text: 'Target protein diturunkan ke 0,8 g/kg (kebutuhan umum orang dewasa). Kebutuhan protein, garam, kalium, dan cairan pada penyakit ginjal sangat individual — ikuti anjuran dokter.',
    });
  }
  if (cond.has('diabetes')) {
    notices.push({
      level: 'warn',
      title: 'Diabetes',
      text: 'Bila memakai insulin atau obat penurun gula, mengurangi makan atau berolahraga bisa memicu gula darah terlalu rendah (hipoglikemia). Diskusikan target dengan dokter dan bawa camilan manis saat berolahraga.',
    });
  }
  if (cond.has('jantung')) {
    notices.push({
      level: 'warn',
      title: 'Jantung / tekanan darah',
      text: 'Pilih intensitas olahraga ringan–sedang, hindari menahan napas saat mengangkat beban, dan batasi garam (< 1 sendok teh/hari). Hentikan latihan bila nyeri dada, pusing, atau sesak.',
    });
  }
  if (opts.ramadan && (cond.has('hamil') || cond.has('menyusui') || cond.has('diabetes') || cond.has('ginjal'))) {
    notices.push({
      level: 'warn',
      title: 'Puasa dengan kondisi khusus',
      text: 'Hamil, menyusui, diabetes, dan penyakit ginjal termasuk kondisi yang perlu izin dokter sebelum berpuasa. Batalkan puasa bila lemas berat, pusing, atau gula darah < 70 mg/dL.',
    });
  }

  return { goal, weeklyRateKg: rate, targetWeightKg, minHealthyKg, extraKcal, proteinPerKg, calories, notices };
}

/** Target kalori harian (sudah melewati pengaman kesehatan). 1 kg lemak ≈ 7700 kkal. */
export function targetCalories(p: Profile): number {
  return healthSafety(p).calories;
}

/** Target makro (gram): protein 1.6 g/kg saat diet, 1.2 g/kg saat jaga (0,8 bila ginjal); lemak 25% kalori; sisanya karbo. */
export function macroTargets(p: Profile) {
  const s = healthSafety(p);
  const kcal = s.calories;
  const protein = Math.round(p.weightKg * s.proteinPerKg);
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
  const s = healthSafety(p);
  if (s.goal === 'jaga' || s.weeklyRateKg <= 0) return null;
  const diff = s.goal === 'turun' ? p.weightKg - s.targetWeightKg : s.targetWeightKg - p.weightKg;
  if (diff <= 0) return null;
  return Math.ceil(diff / s.weeklyRateKg);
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
