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

/** Rangkuman 7 hari terakhir (termasuk hari ini) untuk evaluasi mingguan. */
export function useWeeklySummary() {
  const profile = useStore((s) => s.profile);
  const foodLog = useStore((s) => s.foodLog);
  const workouts = useStore((s) => s.workouts);
  const water = useStore((s) => s.water);
  const weights = useStore((s) => s.weights);
  const waist = useStore((s) => s.waist);

  return useMemo(() => {
    const today = todayKey();
    const start = addDays(today, -6);
    const inWeek = (d: string) => d >= start && d <= today;
    const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

    const foods = foodLog.filter((f) => inWeek(f.date));
    const loggedDays = new Set(foods.map((f) => f.date));
    const kcalPerDay = days.map((d) => foods.filter((f) => f.date === d).reduce((t, f) => t + f.calories, 0));
    const loggedKcal = kcalPerDay.filter((k) => k > 0);
    const avgKcal = loggedKcal.length ? loggedKcal.reduce((a, b) => a + b, 0) / loggedKcal.length : 0;
    const target = profile ? macroTargets(profile).calories : 2000;
    const onTargetDays = loggedKcal.filter((k) => Math.abs(k - target) / target <= 0.1).length;

    const wk = workouts.filter((w) => inWeek(w.date));
    const waterTarget = profile ? waterTargetGlasses(profile) : 8;
    const waterDays = days.filter((d) => (water[d] ?? 0) >= waterTarget).length;

    // perubahan: nilai terakhir dalam minggu ini vs nilai terakhir sebelum minggu ini (atau pertama di minggu ini)
    const change = <T extends { date: string }>(arr: T[], pick: (x: T) => number) => {
      const within = arr.filter((x) => inWeek(x.date));
      if (!within.length) return null;
      const before = arr.filter((x) => x.date < start);
      const base = before.length ? before[before.length - 1] : within[0];
      if (base === within[within.length - 1]) return null;
      return pick(within[within.length - 1]) - pick(base);
    };

    return {
      days,
      kcalPerDay,
      loggedDays: loggedDays.size,
      avgKcal,
      target,
      onTargetDays,
      workoutCount: wk.length,
      workoutMinutes: wk.reduce((t, w) => t + w.minutes, 0),
      burned: wk.reduce((t, w) => t + w.caloriesBurned, 0),
      waterDays,
      weightChange: change(weights, (w) => w.weightKg),
      waistChange: change(waist, (w) => w.cm),
    };
  }, [profile, foodLog, workouts, water, weights, waist]);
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
