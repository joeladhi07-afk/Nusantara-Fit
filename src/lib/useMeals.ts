import { useMemo } from 'react';
import { useStore } from '../store';
import { mealConfig } from './labels';

/** Label, urutan & pembagian kalori waktu makan sesuai mode (normal / Ramadan). */
export function useMeals() {
  const ramadan = useStore((s) => s.ramadan.enabled);
  return useMemo(() => mealConfig(ramadan), [ramadan]);
}
