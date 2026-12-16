import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CustomFood, FoodLogEntry, MealType, Profile, RamadanSettings, ReminderSettings, WaistEntry, WeightEntry, WorkoutLogEntry } from './types';
import { todayKey, uid } from './lib/calc';

export interface ActiveProgram {
  programId: string;
  startDate: string; // YYYY-MM-DD (hari Senin minggu pertama atau tanggal mulai)
}

interface State {
  profile: Profile | null;
  foodLog: FoodLogEntry[];
  water: Record<string, number>; // tanggal -> jumlah gelas
  weights: WeightEntry[];
  workouts: WorkoutLogEntry[];
  activeProgram: ActiveProgram | null;
  favorites: string[]; // id resep
  mealPlanSeed: number;
  waist: WaistEntry[];
  ramadan: RamadanSettings;
  dailyBudget: number | null; // Rupiah per hari, null = tanpa batas
  customFoods: CustomFood[]; // "Makanan saya"
  reminders: ReminderSettings;
  lastBackupAt: string | null; // ISO, waktu terakhir ekspor cadangan
  hydrated: boolean;

  setProfile: (p: Profile) => void;
  addFood: (e: Omit<FoodLogEntry, 'id'>) => void;
  removeFood: (id: string) => void;
  /** Salin semua catatan satu waktu makan dari tanggal lain (fitur "ulangi kemarin"). */
  copyMeal: (fromDate: string, toDate: string, meal: MealType) => void;
  logWaist: (cm: number, date?: string) => void;
  setRamadan: (r: Partial<RamadanSettings>) => void;
  setDailyBudget: (rp: number | null) => void;
  /** Simpan/ubah makanan buatan pengguna; mengembalikan id-nya. */
  saveCustomFood: (f: Omit<CustomFood, 'id' | 'createdAt'>, id?: string) => string;
  removeCustomFood: (id: string) => void;
  setReminders: (patch: Partial<ReminderSettings>) => void;
  setWater: (date: string, glasses: number) => void;
  logWeight: (weightKg: number, date?: string) => void;
  addWorkout: (w: Omit<WorkoutLogEntry, 'id'>) => void;
  startProgram: (programId: string) => void;
  stopProgram: () => void;
  toggleFavorite: (recipeId: string) => void;
  shuffleMealPlan: () => void;
  resetAll: () => void;
  /** Ganti seluruh data dengan isi file cadangan (sudah divalidasi). */
  restoreBackup: (data: BackupData) => void;
  markBackedUp: () => void;
}

/** Data yang ikut dicadangkan: semua state tersimpan kecuali penanda teknis. */
export type BackupData = Omit<State, 'hydrated' | 'lastBackupAt' | ActionKeys>;
type ActionKeys = { [K in keyof State]: State[K] extends (...args: never[]) => unknown ? K : never }[keyof State];

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  meals: { on: true, sarapan: '07:00', makan_siang: '12:00', makan_malam: '18:30' },
  water: { on: true, start: '08:00', end: '20:00', everyHours: 2 },
  workout: { on: true, time: '16:30' },
  weigh: { on: true, weekday: 1, time: '06:30' },
  ramadan: { on: true, sahurMinutesBefore: 60 },
  backup: true,
};

const initial: BackupData = {
  profile: null,
  foodLog: [],
  water: {},
  weights: [],
  workouts: [],
  activeProgram: null,
  favorites: [],
  mealPlanSeed: 1,
  waist: [],
  ramadan: { enabled: false, cityId: 'jakarta' },
  dailyBudget: null,
  customFoods: [],
  reminders: DEFAULT_REMINDERS,
};

export const INITIAL_DATA: BackupData = initial;

export const useStore = create<State>()(
  persist(
    (set) => ({
      ...initial,
      lastBackupAt: null,
      hydrated: false,

      setProfile: (p) =>
        set((s) => {
          // catat berat awal / perubahan berat dari profil ke riwayat
          const today = todayKey();
          const weights = s.weights.filter((w) => w.date !== today);
          weights.push({ date: today, weightKg: p.weightKg });
          weights.sort((a, b) => a.date.localeCompare(b.date));
          return { profile: p, weights };
        }),

      addFood: (e) => set((s) => ({ foodLog: [...s.foodLog, { ...e, id: uid() }] })),
      removeFood: (id) => set((s) => ({ foodLog: s.foodLog.filter((f) => f.id !== id) })),

      copyMeal: (fromDate, toDate, meal) =>
        set((s) => {
          const src = s.foodLog.filter((f) => f.date === fromDate && f.meal === meal);
          return { foodLog: [...s.foodLog, ...src.map((f) => ({ ...f, id: uid(), date: toDate }))] };
        }),

      logWaist: (cm, date = todayKey()) =>
        set((s) => {
          const waist = s.waist.filter((w) => w.date !== date);
          waist.push({ date, cm });
          waist.sort((a, b) => a.date.localeCompare(b.date));
          return { waist };
        }),

      setRamadan: (r) => set((s) => ({ ramadan: { ...s.ramadan, ...r } })),
      setDailyBudget: (rp) => set({ dailyBudget: rp }),

      saveCustomFood: (f, id) => {
        const finalId = id ?? `saya-${uid()}`;
        set((s) => {
          const existing = s.customFoods.find((c) => c.id === finalId);
          const item: CustomFood = { ...f, id: finalId, createdAt: existing?.createdAt ?? new Date().toISOString() };
          return { customFoods: existing ? s.customFoods.map((c) => (c.id === finalId ? item : c)) : [item, ...s.customFoods] };
        });
        return finalId;
      },
      setReminders: (patch) => set((s) => ({ reminders: { ...s.reminders, ...patch } })),
      removeCustomFood: (id) => set((s) => ({ customFoods: s.customFoods.filter((c) => c.id !== id) })),

      setWater: (date, glasses) => set((s) => ({ water: { ...s.water, [date]: Math.max(0, glasses) } })),

      logWeight: (weightKg, date = todayKey()) =>
        set((s) => {
          const weights = s.weights.filter((w) => w.date !== date);
          weights.push({ date, weightKg });
          weights.sort((a, b) => a.date.localeCompare(b.date));
          const isLatest = weights[weights.length - 1].date === date;
          return {
            weights,
            profile: s.profile && isLatest ? { ...s.profile, weightKg } : s.profile,
          };
        }),

      addWorkout: (w) => set((s) => ({ workouts: [...s.workouts, { ...w, id: uid() }] })),

      startProgram: (programId) => set({ activeProgram: { programId, startDate: todayKey() } }),
      stopProgram: () => set({ activeProgram: null }),

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id],
        })),

      shuffleMealPlan: () => set((s) => ({ mealPlanSeed: s.mealPlanSeed + 1 })),

      resetAll: () => set({ ...initial, lastBackupAt: null }),
      restoreBackup: (data) => set({ ...initial, ...data }),
      markBackedUp: () => set({ lastBackupAt: new Date().toISOString() }),
    }),
    {
      name: 'nusantara-fit',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);
