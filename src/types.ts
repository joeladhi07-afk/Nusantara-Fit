// ===== Kontrak data bersama: dipakai oleh data (src/data) dan UI =====

export type MealType = 'sarapan' | 'makan_siang' | 'makan_malam' | 'camilan';

export type Region =
  | 'Sumatra'
  | 'Jawa'
  | 'Bali & Nusa Tenggara'
  | 'Kalimantan'
  | 'Sulawesi'
  | 'Maluku & Papua'
  | 'Nasional';

export type RecipeTag =
  | 'tinggi_protein'
  | 'rendah_karbo'
  | 'rendah_lemak'
  | 'tinggi_serat'
  | 'vegetarian'
  | 'tanpa_santan'
  | 'hemat'
  | 'cepat'
  | 'ramah_diabetes'
  | 'menu_ramadan'; // cocok untuk sahur / takjil / berbuka

export interface Nutrition {
  calories: number; // kkal per porsi
  protein: number; // gram
  carbs: number; // gram
  fat: number; // gram
  fiber: number; // gram
}

export interface Ingredient {
  name: string; // "Dada ayam tanpa kulit"
  amount: string; // "150 g" / "2 siung" / "1 sdm"
}

export interface Recipe {
  id: string; // kebab-case unik, mis. "pepes-ikan-kembung"
  name: string;
  emoji: string;
  region: Region;
  origin: string; // daerah spesifik, mis. "Sunda, Jawa Barat"
  mealTypes: MealType[];
  description: string; // 1–2 kalimat
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: 'mudah' | 'sedang' | 'sulit';
  costPerServing: number; // Rupiah, estimasi
  nutrition: Nutrition; // PER PORSI
  ingredients: Ingredient[];
  steps: string[];
  dietTips: string[]; // alasan sehat + tips modifikasi
  tags: RecipeTag[];
}

export type FoodCategory =
  | 'makanan_pokok'
  | 'lauk_hewani'
  | 'lauk_nabati'
  | 'sayur'
  | 'buah'
  | 'jajanan'
  | 'minuman'
  | 'makanan_jadi';

export interface FoodItem {
  id: string;
  name: string; // "Nasi putih"
  portion: string; // "1 centong (100 g)"
  category: FoodCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  aliases?: string[]; // nama lain/singkatan untuk pencarian, mis. ['nasgor']
}

/** Makanan buatan pengguna ("Makanan saya"), tersimpan di HP. */
export interface CustomFood extends FoodItem {
  createdAt: string; // ISO
}

export type MuscleGroup =
  | 'dada'
  | 'punggung'
  | 'bahu'
  | 'lengan'
  | 'inti'
  | 'kaki'
  | 'bokong'
  | 'seluruh_tubuh'
  | 'kardio'
  | 'fleksibilitas';

export type Equipment =
  | 'tanpa_alat'
  | 'matras'
  | 'kursi'
  | 'dumbbell'
  | 'resistance_band'
  | 'tali_skipping'
  | 'sepeda';

export type Level = 'pemula' | 'menengah' | 'lanjut';

export interface Exercise {
  id: string; // kebab-case unik, mis. "push-up"
  name: string;
  emoji: string;
  muscleGroups: MuscleGroup[];
  equipment: Equipment[];
  level: Level;
  met: number; // Metabolic Equivalent of Task
  mode: 'reps' | 'durasi'; // dihitung per repetisi atau per detik
  description: string;
  instructions: string[];
  tips: string[];
  commonMistakes: string[];
  easierVariation?: string;
  harderVariation?: string;
}

export interface WorkoutItem {
  exerciseId: string; // harus ada di daftar exercises
  sets: number;
  reps?: number; // untuk mode 'reps'
  durationSec?: number; // untuk mode 'durasi'
  restSec: number; // istirahat antar set
}

export interface WorkoutDay {
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Senin
  title: string; // "Full Body A" / "Istirahat Aktif"
  isRest: boolean;
  restNote?: string; // saran saat hari istirahat (mis. jalan santai 20 menit)
  warmup: WorkoutItem[];
  main: WorkoutItem[];
  cooldown: WorkoutItem[];
}

export interface WeekProgression {
  week: number; // 1..durationWeeks
  setsDelta: number; // tambahan set untuk gerakan inti (0, 1, ...)
  intensity: number; // pengali reps/durasi, mis. 1, 1.1, 1.2
  note: string; // "Fokus teknik", "Tambah 1 set" ...
}

export type ProgramGoal = 'bakar_lemak' | 'kekuatan' | 'kardio' | 'fleksibilitas' | 'pemula';

export interface Program {
  id: string;
  name: string;
  emoji: string;
  goal: ProgramGoal;
  level: Level;
  durationWeeks: number;
  daysPerWeek: number; // jumlah hari latihan (bukan istirahat)
  minutesPerSession: number;
  equipment: Equipment[];
  description: string;
  benefits: string[];
  schedule: WorkoutDay[]; // template 1 minggu, 7 hari (Senin..Minggu)
  progression: WeekProgression[]; // panjang = durationWeeks
}

// ===== Data pengguna (disimpan di localStorage) =====

export type Gender = 'pria' | 'wanita';
export type ActivityLevel = 'sangat_ringan' | 'ringan' | 'sedang' | 'aktif' | 'sangat_aktif';
export type Goal = 'turun' | 'jaga' | 'naik';

export interface Profile {
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activity: ActivityLevel;
  goal: Goal;
  weeklyRateKg: number; // target perubahan per minggu, mis. 0.5
  conditions?: HealthCondition[]; // opsional: profil lama belum punya
}

export type HealthCondition = 'hamil' | 'menyusui' | 'diabetes' | 'jantung' | 'ginjal' | 'gangguan_makan';

export interface FoodLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  name: string;
  servings: number;
  calories: number; // total (sudah dikali servings)
  protein: number;
  carbs: number;
  fat: number;
  sourceId?: string; // id resep / food item
}

export interface WorkoutLogEntry {
  id: string;
  date: string;
  name: string;
  programId?: string;
  minutes: number;
  caloriesBurned: number;
}

export interface WeightEntry {
  date: string;
  weightKg: number;
}

export interface WaistEntry {
  date: string;
  cm: number;
}

/** Pengingat lokal (notifikasi di HP). Jam dalam format "HH:MM" waktu HP. */
export interface ReminderSettings {
  enabled: boolean; // sakelar utama
  meals: { on: boolean; sarapan: string; makan_siang: string; makan_malam: string };
  water: { on: boolean; start: string; end: string; everyHours: number };
  workout: { on: boolean; time: string };
  weigh: { on: boolean; weekday: number; time: string }; // weekday 1 = Senin … 7 = Minggu
  ramadan: { on: boolean; sahurMinutesBefore: number }; // sahur (sebelum imsak), berbuka, minum malam
  backup: boolean;
}

export interface RamadanSettings {
  enabled: boolean;
  cityId: string; // id dari daftar kota di src/lib/ramadan.ts
}
