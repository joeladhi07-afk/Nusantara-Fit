import { recipes } from '../data/recipes';
import type { MealType, Recipe } from '../types';
import { mealConfig, RAMADAN_POOL } from './labels';
import { addDays } from './calc';

export interface PlannedMeal {
  meal: MealType;
  recipe: Recipe;
  portion: number; // pengali porsi (0.5 – 2)
  calories: number;
  cost: number;
}

export interface DayPlan {
  date: string;
  meals: PlannedMeal[];
  total: { calories: number; protein: number; carbs: number; fat: number; cost: number };
}

export interface PlanOptions {
  ramadan?: boolean;
  /** Anggaran makan per hari dalam Rupiah; null = tanpa batas. */
  budget?: number | null;
}

/** PRNG deterministik agar rencana tidak berubah-ubah saat layar dirender ulang. */
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function planDay(date: string, targetKcal: number, seed: number, avoid: Set<string> = new Set(), opts: PlanOptions = {}): DayPlan {
  const rand = rng(hash(date) + seed * 7919);
  const cfg = mealConfig(!!opts.ramadan);
  const meals: PlannedMeal[] = [];
  const used = new Set<string>();

  for (const meal of cfg.order) {
    const target = targetKcal * cfg.split[meal];
    const slotBudget = opts.budget ? opts.budget * cfg.split[meal] : null;
    const accepted = opts.ramadan ? RAMADAN_POOL[meal] : [meal];
    const pool = recipes.filter((r) => r.mealTypes.some((t) => accepted.includes(t)) && !used.has(r.id));

    const scored = pool
      .map((r) => {
        const portion = portionFor(r, target);
        const cost = r.costPerServing * portion;
        let score = Math.abs(r.nutrition.calories * portion - target) / target;
        if (avoid.has(r.id)) score += 0.5; // hindari menu kemarin
        if (slotBudget && cost > slotBudget) score += ((cost - slotBudget) / slotBudget) * 2; // lewat anggaran
        if (opts.ramadan && r.tags.includes('menu_ramadan')) score -= 0.25; // utamakan menu khusus Ramadan
        return { r, portion, cost, score: score + rand() * 0.35 };
      })
      .sort((a, b) => a.score - b.score);
    const pick = scored[0];
    if (!pick) continue;
    used.add(pick.r.id);
    meals.push({ meal, recipe: pick.r, portion: pick.portion, calories: Math.round(pick.r.nutrition.calories * pick.portion), cost: pick.cost });
  }

  // koreksi: porsi dibulatkan per 0,5 sehingga total bisa melebihi target — kurangi porsi yang paling berlebih
  const sumKcal = () => meals.reduce((t, m) => t + m.calories, 0);
  for (let guard = 0; guard < 4 && sumKcal() > targetKcal * 1.08; guard++) {
    const candidates = meals
      .filter((m) => m.portion > 0.5)
      .map((m) => ({ m, over: m.calories - targetKcal * cfg.split[m.meal] }))
      .sort((a, b) => b.over - a.over);
    const c = candidates[0];
    if (!c || c.over <= 0) break;
    c.m.portion -= 0.5;
    c.m.calories = Math.round(c.m.recipe.nutrition.calories * c.m.portion);
    c.m.cost = c.m.recipe.costPerServing * c.m.portion;
  }

  const total = meals.reduce(
    (t, m) => ({
      calories: t.calories + m.recipe.nutrition.calories * m.portion,
      protein: t.protein + m.recipe.nutrition.protein * m.portion,
      carbs: t.carbs + m.recipe.nutrition.carbs * m.portion,
      fat: t.fat + m.recipe.nutrition.fat * m.portion,
      cost: t.cost + m.cost,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0 },
  );
  return { date, meals, total };
}

function portionFor(r: Recipe, target: number) {
  const raw = target / r.nutrition.calories;
  const snackOnly = r.mealTypes.every((t) => t === 'camilan');
  return Math.min(snackOnly ? 1.5 : 2, Math.max(0.5, Math.round(raw * 2) / 2));
}

export function planWeek(startDate: string, targetKcal: number, seed: number, opts: PlanOptions = {}): DayPlan[] {
  const days: DayPlan[] = [];
  let avoid = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const d = planDay(addDays(startDate, i), targetKcal, seed, avoid, opts);
    avoid = new Set(d.meals.map((m) => m.recipe.id));
    days.push(d);
  }
  return days;
}

export interface ShoppingItem {
  name: string;
  uses: { recipe: string; amount: string; times: number }[];
}

/** Daftar belanja: gabungkan bahan dari semua resep di rencana mingguan. */
export function shoppingList(week: DayPlan[]): ShoppingItem[] {
  const recipeCount = new Map<string, { recipe: Recipe; times: number }>();
  for (const d of week)
    for (const m of d.meals) {
      const cur = recipeCount.get(m.recipe.id);
      recipeCount.set(m.recipe.id, { recipe: m.recipe, times: (cur?.times ?? 0) + 1 });
    }

  const items = new Map<string, ShoppingItem>();
  for (const { recipe, times } of recipeCount.values()) {
    for (const ing of recipe.ingredients) {
      const key = ing.name.toLowerCase().split(',')[0].trim();
      const it = items.get(key) ?? { name: ing.name.split(',')[0].trim(), uses: [] };
      it.uses.push({ recipe: recipe.name, amount: ing.amount, times });
      items.set(key, it);
    }
  }
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));
}
