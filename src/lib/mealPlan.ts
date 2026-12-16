import { recipes } from '../data/recipes';
import type { MealType, Recipe } from '../types';
import { MEAL_ORDER, MEAL_SPLIT } from './labels';
import { addDays } from './calc';

export interface PlannedMeal {
  meal: MealType;
  recipe: Recipe;
  portion: number; // pengali porsi (0.5 – 2)
  calories: number;
}

export interface DayPlan {
  date: string;
  meals: PlannedMeal[];
  total: { calories: number; protein: number; carbs: number; fat: number; cost: number };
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

export function planDay(date: string, targetKcal: number, seed: number, avoid: Set<string> = new Set()): DayPlan {
  const rand = rng(hash(date) + seed * 7919);
  const meals: PlannedMeal[] = [];
  const used = new Set<string>();

  for (const meal of MEAL_ORDER) {
    const target = targetKcal * MEAL_SPLIT[meal];
    const pool = recipes.filter((r) => r.mealTypes.includes(meal) && !used.has(r.id));
    // urutkan dari yang paling dekat target (setelah disesuaikan porsinya), hindari yang dipakai kemarin
    const scored = pool
      .map((r) => {
        const portion = portionFor(r, target);
        const diff = Math.abs(r.nutrition.calories * portion - target) / target;
        const penalty = avoid.has(r.id) ? 0.5 : 0;
        return { r, portion, score: diff + penalty + rand() * 0.35 };
      })
      .sort((a, b) => a.score - b.score);
    const pick = scored[0];
    if (!pick) continue;
    used.add(pick.r.id);
    meals.push({ meal, recipe: pick.r, portion: pick.portion, calories: Math.round(pick.r.nutrition.calories * pick.portion) });
  }

  const total = meals.reduce(
    (t, m) => ({
      calories: t.calories + m.recipe.nutrition.calories * m.portion,
      protein: t.protein + m.recipe.nutrition.protein * m.portion,
      carbs: t.carbs + m.recipe.nutrition.carbs * m.portion,
      fat: t.fat + m.recipe.nutrition.fat * m.portion,
      cost: t.cost + m.recipe.costPerServing * m.portion,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0 },
  );
  return { date, meals, total };
}

function portionFor(r: Recipe, target: number) {
  const raw = target / r.nutrition.calories;
  return Math.min(2, Math.max(0.5, Math.round(raw * 2) / 2));
}

export function planWeek(startDate: string, targetKcal: number, seed: number): DayPlan[] {
  const days: DayPlan[] = [];
  let avoid = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const d = planDay(addDays(startDate, i), targetKcal, seed, avoid);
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
