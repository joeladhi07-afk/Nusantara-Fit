import { useMemo } from 'react';
import { useStore } from '../store';
import { addDays, macroTargets, todayKey, waterTargetGlasses } from './calc';

/** Ringkasan satu hari: kalori masuk, terbakar, makro, air. */
export function useDaySummary(date: string) {
  const profile = useStore((s) => s.profile);
  const foodLog = useStore((s) => s.foodLog);
  const workouts = useStore((s) => s.workouts);
  const water = useStore((s) => s.water[date] ?? 0);

  return useMemo(() => {
    const foods = foodLog.filter((f) => f.date === date);
    const eaten = foods.reduce(
      (t, f) => ({ calories: t.calories + f.calories, protein: t.protein + f.protein, carbs: t.carbs + f.carbs, fat: t.fat + f.fat }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
    const burned = workouts.filter((w) => w.date === date).reduce((t, w) => t + w.caloriesBurned, 0);
    const target = profile ? macroTargets(profile) : { calories: 2000, protein: 60, carbs: 275, fat: 55 };
    const waterTarget = profile ? waterTargetGlasses(profile) : 8;
    return { foods, eaten, burned, target, water, waterTarget, remaining: target.calories - eaten.calories + burned };
  }, [profile, foodLog, workouts, water, date]);
}

/** Streak: jumlah hari berturut-turut (sampai hari ini/kemarin) yang ada catatan makan atau olahraga. */
export function useStreak() {
  const foodLog = useStore((s) => s.foodLog);
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => {
    const days = new Set([...foodLog.map((f) => f.date), ...workouts.map((w) => w.date)]);
    let d = todayKey();
    if (!days.has(d)) d = addDays(d, -1);
    let n = 0;
    while (days.has(d)) {
      n++;
      d = addDays(d, -1);
    }
    return n;
  }, [foodLog, workouts]);
}
