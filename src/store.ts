import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { FoodLogEntry, Profile, WeightEntry, WorkoutLogEntry } from './types';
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
  hydrated: boolean;

  setProfile: (p: Profile) => void;
  addFood: (e: Omit<FoodLogEntry, 'id'>) => void;
  removeFood: (id: string) => void;
  setWater: (date: string, glasses: number) => void;
  logWeight: (weightKg: number, date?: string) => void;
  addWorkout: (w: Omit<WorkoutLogEntry, 'id'>) => void;
  startProgram: (programId: string) => void;
  stopProgram: () => void;
  toggleFavorite: (recipeId: string) => void;
  shuffleMealPlan: () => void;
  resetAll: () => void;
}

const initial = {
  profile: null,
  foodLog: [],
  water: {},
  weights: [],
  workouts: [],
  activeProgram: null,
  favorites: [],
  mealPlanSeed: 1,
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      ...initial,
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

      resetAll: () => set({ ...initial }),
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
