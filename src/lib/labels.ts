import type { Equipment, Level, MealType, MuscleGroup, ProgramGoal, RecipeTag, FoodCategory } from '../types';

export const MEAL_LABEL: Record<MealType, string> = {
  sarapan: 'Sarapan',
  makan_siang: 'Makan Siang',
  makan_malam: 'Makan Malam',
  camilan: 'Camilan',
};

export const MEAL_EMOJI: Record<MealType, string> = {
  sarapan: '🌅',
  makan_siang: '☀️',
  makan_malam: '🌙',
  camilan: '🍎',
};

export const MEAL_ORDER: MealType[] = ['sarapan', 'makan_siang', 'makan_malam', 'camilan'];

/** Porsi kalori harian per waktu makan. */
export const MEAL_SPLIT: Record<MealType, number> = {
  sarapan: 0.25,
  makan_siang: 0.35,
  makan_malam: 0.3,
  camilan: 0.1,
};

export const TAG_LABEL: Record<RecipeTag, string> = {
  tinggi_protein: 'Tinggi protein',
  rendah_karbo: 'Rendah karbo',
  rendah_lemak: 'Rendah lemak',
  tinggi_serat: 'Tinggi serat',
  vegetarian: 'Vegetarian',
  tanpa_santan: 'Tanpa santan',
  hemat: 'Hemat',
  cepat: 'Cepat',
  ramah_diabetes: 'Ramah diabetes',
};

export const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  dada: 'Dada',
  punggung: 'Punggung',
  bahu: 'Bahu',
  lengan: 'Lengan',
  inti: 'Perut/Inti',
  kaki: 'Kaki',
  bokong: 'Bokong',
  seluruh_tubuh: 'Seluruh tubuh',
  kardio: 'Kardio',
  fleksibilitas: 'Kelenturan',
};

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  tanpa_alat: 'Tanpa alat',
  matras: 'Matras',
  kursi: 'Kursi',
  dumbbell: 'Dumbbell',
  resistance_band: 'Resistance band',
  tali_skipping: 'Tali skipping',
  sepeda: 'Sepeda',
};

export const LEVEL_LABEL: Record<Level, string> = {
  pemula: 'Pemula',
  menengah: 'Menengah',
  lanjut: 'Lanjut',
};

export const GOAL_LABEL: Record<ProgramGoal, string> = {
  bakar_lemak: 'Bakar lemak',
  kekuatan: 'Kekuatan',
  kardio: 'Kardio',
  fleksibilitas: 'Kelenturan',
  pemula: 'Pemula',
};

export const FOOD_CATEGORY_LABEL: Record<FoodCategory, string> = {
  makanan_pokok: 'Makanan pokok',
  lauk_hewani: 'Lauk hewani',
  lauk_nabati: 'Lauk nabati',
  sayur: 'Sayur',
  buah: 'Buah',
  jajanan: 'Jajanan',
  minuman: 'Minuman',
  makanan_jadi: 'Makanan jadi',
};

export const SAFETY_NOTE =
  'Hentikan latihan bila terasa nyeri dada, pusing, atau sesak berlebihan. Konsultasikan ke dokter bila punya riwayat penyakit jantung, hipertensi, diabetes, atau cedera sendi.';
