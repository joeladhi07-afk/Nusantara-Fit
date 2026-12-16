// Format file cadangan NusantaraFit. Fungsi murni (tanpa I/O) agar mudah diuji.
import type { BackupData } from '../store';
import type { CustomFood, FoodCategory, FoodLogEntry, HealthCondition, Profile, WaistEntry, WeightEntry, WorkoutLogEntry } from '../types';

export const BACKUP_APP = 'NusantaraFit';
export const BACKUP_FORMAT = 1;
const MAX_BYTES = 20 * 1024 * 1024;

export interface BackupFile {
  app: typeof BACKUP_APP;
  format: number;
  exportedAt: string;
  data: BackupData;
}

export interface BackupSummary {
  exportedAt: string;
  name: string | null;
  foods: number;
  workouts: number;
  weights: number;
  customFoods: number;
  days: number; // jumlah hari yang punya catatan makan
  skipped: number; // entri rusak yang dibuang
}

export function serializeBackup(data: BackupData, now = new Date()): string {
  const file: BackupFile = { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now.toISOString(), data };
  return JSON.stringify(file);
}

export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `nusantarafit-cadangan-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

// ===== Validasi =====

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isDate = (v: unknown): v is string => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => isStr(v) && (list as readonly string[]).includes(v);

const MEALS = ['sarapan', 'makan_siang', 'makan_malam', 'camilan'] as const;
const GENDERS = ['pria', 'wanita'] as const;
const GOALS = ['turun', 'jaga', 'naik'] as const;
const ACTIVITIES = ['sangat_ringan', 'ringan', 'sedang', 'aktif', 'sangat_aktif'] as const;
const FOOD_CATEGORIES: readonly FoodCategory[] = ['makanan_pokok', 'lauk_hewani', 'lauk_nabati', 'sayur', 'buah', 'jajanan', 'minuman', 'makanan_jadi'];
const CONDITIONS: readonly HealthCondition[] =['hamil', 'menyusui', 'diabetes', 'jantung', 'ginjal', 'gangguan_makan'];

function parseProfile(v: unknown): Profile | null | undefined {
  if (v === null || v === undefined) return null;
  if (!isObj(v)) return undefined;
  const ok =
    isStr(v.name) &&
    oneOf(v.gender, GENDERS) &&
    isNum(v.age) &&
    isNum(v.heightCm) &&
    isNum(v.weightKg) &&
    isNum(v.targetWeightKg) &&
    oneOf(v.activity, ACTIVITIES) &&
    oneOf(v.goal, GOALS) &&
    isNum(v.weeklyRateKg);
  if (!ok) return undefined;
  const conditions = Array.isArray(v.conditions) ? v.conditions.filter((c): c is HealthCondition => oneOf(c, CONDITIONS)) : [];
  return {
    name: v.name as string,
    gender: v.gender as Profile['gender'],
    age: v.age as number,
    heightCm: v.heightCm as number,
    weightKg: v.weightKg as number,
    targetWeightKg: v.targetWeightKg as number,
    activity: v.activity as Profile['activity'],
    goal: v.goal as Profile['goal'],
    weeklyRateKg: v.weeklyRateKg as number,
    conditions,
  };
}

/** Ambil entri yang valid saja; hitung yang dibuang. */
function keep<T>(v: unknown, valid: (x: Obj) => boolean, counter: { n: number }): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const x of v) {
    if (isObj(x) && valid(x)) out.push(x as T);
    else counter.n++;
  }
  return out;
}

export type ParseResult = { ok: true; data: BackupData; summary: BackupSummary } | { ok: false; error: string };

/** Baca & validasi isi file cadangan. `defaults` = state awal aplikasi untuk kunci yang tidak ada. */
export function parseBackup(text: string, defaults: BackupData): ParseResult {
  if (text.length > MAX_BYTES) return { ok: false, error: 'File terlalu besar untuk sebuah cadangan NusantaraFit.' };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File bukan JSON yang valid. Pastikan memilih file cadangan dari NusantaraFit (.json).' };
  }
  if (!isObj(json) || json.app !== BACKUP_APP || !isObj(json.data)) {
    return { ok: false, error: 'File ini bukan cadangan NusantaraFit.' };
  }
  if (!isNum(json.format) || json.format > BACKUP_FORMAT) {
    return { ok: false, error: 'Cadangan dibuat oleh versi aplikasi yang lebih baru. Perbarui NusantaraFit lalu coba lagi.' };
  }

  const d = json.data;
  const profile = parseProfile(d.profile);
  if (profile === undefined) return { ok: false, error: 'Data profil di file cadangan rusak.' };
  if (profile === null) return { ok: false, error: 'Cadangan ini kosong (belum ada profil), jadi tidak dipulihkan.' };

  const skipped = { n: 0 };
  const foodLog = keep<FoodLogEntry>(
    d.foodLog,
    (x) => isStr(x.id) && isDate(x.date) && oneOf(x.meal, MEALS) && isStr(x.name) && isNum(x.servings) && isNum(x.calories) && isNum(x.protein) && isNum(x.carbs) && isNum(x.fat),
    skipped,
  );
  const weights = keep<WeightEntry>(d.weights, (x) => isDate(x.date) && isNum(x.weightKg), skipped);
  const waist = keep<WaistEntry>(d.waist, (x) => isDate(x.date) && isNum(x.cm), skipped);
  const workouts = keep<WorkoutLogEntry>(
    d.workouts,
    (x) => isStr(x.id) && isDate(x.date) && isStr(x.name) && isNum(x.minutes) && isNum(x.caloriesBurned),
    skipped,
  );

  const customFoods = keep<CustomFood>(
    d.customFoods,
    (x) =>
      isStr(x.id) && isStr(x.name) && isStr(x.portion) && oneOf(x.category, FOOD_CATEGORIES) && isNum(x.calories) && isNum(x.protein) && isNum(x.carbs) && isNum(x.fat) && isStr(x.createdAt),
    skipped,
  ).map((f) => ({ ...f, aliases: Array.isArray(f.aliases) ? f.aliases.filter(isStr) : undefined }));

  const water: Record<string, number> = {};
  if (isObj(d.water)) for (const [k, v] of Object.entries(d.water)) if (isDate(k) && isNum(v)) water[k] = v;

  const ap = d.activeProgram;
  const activeProgram = isObj(ap) && isStr(ap.programId) && isDate(ap.startDate) ? { programId: ap.programId, startDate: ap.startDate } : null;
  const rm = d.ramadan;
  const ramadan = isObj(rm) && typeof rm.enabled === 'boolean' && isStr(rm.cityId) ? { enabled: rm.enabled, cityId: rm.cityId } : defaults.ramadan;

  const data: BackupData = {
    ...defaults,
    profile,
    foodLog,
    water,
    weights,
    waist,
    workouts,
    activeProgram,
    favorites: Array.isArray(d.favorites) ? d.favorites.filter(isStr) : [],
    mealPlanSeed: isNum(d.mealPlanSeed) ? d.mealPlanSeed : defaults.mealPlanSeed,
    ramadan,
    dailyBudget: isNum(d.dailyBudget) ? d.dailyBudget : null,
    customFoods,
  };

  return {
    ok: true,
    data,
    summary: {
      exportedAt: isStr(json.exportedAt) ? json.exportedAt : '',
      name: profile?.name ?? null,
      foods: foodLog.length,
      workouts: workouts.length,
      weights: weights.length,
      customFoods: customFoods.length,
      days: new Set(foodLog.map((f) => f.date)).size,
      skipped: skipped.n,
    },
  };
}
