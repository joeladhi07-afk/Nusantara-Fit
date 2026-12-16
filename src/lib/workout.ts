import { exercises } from '../data/exercises';
import { programs } from '../data/programs';
import type { Exercise, Program, WorkoutDay, WorkoutItem } from '../types';
import { addDays, daysBetween, dayOfWeek } from './calc';

const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
export const getExercise = (id: string): Exercise | undefined => exerciseMap.get(id);
export const getProgram = (id: string): Program | undefined => programs.find((p) => p.id === id);

/** Terapkan progresi mingguan ke item inti (warmup/cooldown tidak diubah). */
export function applyProgression(program: Program, week: number, day: WorkoutDay): WorkoutDay {
  const prog = program.progression.find((p) => p.week === week) ?? program.progression[0];
  const scale = (it: WorkoutItem): WorkoutItem => ({
    ...it,
    sets: it.sets + (prog?.setsDelta ?? 0),
    reps: it.reps ? Math.round(it.reps * (prog?.intensity ?? 1)) : undefined,
    durationSec: it.durationSec ? Math.round((it.durationSec * (prog?.intensity ?? 1)) / 5) * 5 : undefined,
  });
  return { ...day, main: day.main.map(scale) };
}

/** Posisi program aktif hari ini: minggu ke-berapa dan jadwal harinya. */
export function programToday(program: Program, startDate: string, today: string) {
  const elapsed = Math.max(0, daysBetween(startDate, today));
  const week = Math.floor(elapsed / 7) + 1;
  const finished = week > program.durationWeeks;
  const dow = dayOfWeek(today);
  const baseDay = program.schedule.find((d) => d.dayOfWeek === dow)!;
  return { week: Math.min(week, program.durationWeeks), finished, day: applyProgression(program, Math.min(week, program.durationWeeks), baseDay) };
}

export type Step =
  | { kind: 'work'; section: 'Pemanasan' | 'Latihan inti' | 'Pendinginan'; item: WorkoutItem; exercise: Exercise; set: number; totalSets: number }
  | { kind: 'rest'; seconds: number; next: string };

/** Ubah satu hari latihan jadi urutan langkah (gerakan & istirahat) untuk pemutar latihan. */
export function buildSteps(day: WorkoutDay): Step[] {
  const steps: Step[] = [];
  const sections: ['Pemanasan' | 'Latihan inti' | 'Pendinginan', WorkoutItem[]][] = [
    ['Pemanasan', day.warmup],
    ['Latihan inti', day.main],
    ['Pendinginan', day.cooldown],
  ];
  for (const [section, items] of sections) {
    for (const item of items) {
      const exercise = getExercise(item.exerciseId);
      if (!exercise) continue;
      for (let s = 1; s <= item.sets; s++) {
        steps.push({ kind: 'work', section, item, exercise, set: s, totalSets: item.sets });
        if (section === 'Latihan inti' && item.restSec > 0) {
          steps.push({ kind: 'rest', seconds: item.restSec, next: exercise.name });
        }
      }
    }
  }
  // buang istirahat di akhir & isi nama gerakan berikutnya yang benar
  while (steps.length && steps[steps.length - 1].kind === 'rest') steps.pop();
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (s.kind === 'rest') {
      const nxt = steps.slice(i + 1).find((x) => x.kind === 'work');
      if (nxt && nxt.kind === 'work') s.next = nxt.exercise.name;
    }
  }
  return steps;
}

/** Perkiraan detik kerja suatu langkah (untuk gerakan repetisi ±3 detik/rep). */
export function workSeconds(item: WorkoutItem): number {
  if (item.durationSec) return item.durationSec;
  return (item.reps ?? 10) * 3;
}

export function estimateMinutes(day: WorkoutDay): number {
  const all = [...day.warmup, ...day.main, ...day.cooldown];
  const sec = all.reduce((t, it) => t + it.sets * (workSeconds(it) + it.restSec), 0);
  return Math.round(sec / 60);
}

export function weekDates(startDate: string, week: number): string[] {
  const first = addDays(startDate, (week - 1) * 7);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}
