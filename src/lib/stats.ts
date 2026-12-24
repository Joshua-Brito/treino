import type { WorkoutRoutine, WorkoutSession } from '../types/workout';
import { formatShortDatePtBr } from './date';

export function normalizeExerciseName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function matchesExercise(
  a: { exerciseId?: string; name: string },
  b: { exerciseId?: string; name: string }
): boolean {
  if (a.exerciseId && b.exerciseId && a.exerciseId === b.exerciseId) {
    return true;
  }
  const na = normalizeExerciseName(a.name);
  const nb = normalizeExerciseName(b.name);
  return na.length > 0 && na === nb;
}

export interface ExerciseRecord {
  maxWeight: number;
  bestRepsAtMaxWeight: number;
  lastWeight?: number;
  lastReps?: number;
  hasHistory: boolean;
}

function compareSessionsChronological(a: WorkoutSession, b: WorkoutSession): number {
  const dateCmp = a.date.localeCompare(b.date);
  if (dateCmp !== 0) return dateCmp;
  return a.completedAt.localeCompare(b.completedAt);
}

export function getExerciseRecord(
  sessions: WorkoutSession[],
  exercise: { exerciseId?: string; name: string },
  upToDateKey?: string
): ExerciseRecord {
  const sorted = [...sessions]
    .filter((s) => (upToDateKey ? s.date <= upToDateKey : true))
    .sort(compareSessionsChronological);

  let maxWeight = 0;
  let bestRepsAtMaxWeight = 0;
  let lastWeight: number | undefined;
  let lastReps: number | undefined;
  let hasHistory = false;

  for (const session of sorted) {
    for (const entry of session.exercises) {
      if (!entry.completed) continue;
      if (entry.weight <= 0 && entry.reps <= 0) continue;
      if (!matchesExercise(entry, exercise)) continue;

      hasHistory = true;
      lastWeight = entry.weight;
      lastReps = entry.reps;

      if (entry.weight > maxWeight) {
        maxWeight = entry.weight;
        bestRepsAtMaxWeight = entry.reps;
      } else if (entry.weight === maxWeight && entry.reps > bestRepsAtMaxWeight) {
        bestRepsAtMaxWeight = entry.reps;
      }
    }
  }

  return { maxWeight, bestRepsAtMaxWeight, lastWeight, lastReps, hasHistory };
}

export function detectAutoPR(
  record: ExerciseRecord,
  weight: number,
  reps: number
): boolean {
  if (!record.hasHistory) return false;
  if (weight <= 0 && reps <= 0) return false;

  if (weight > record.maxWeight) return true;
  if (weight === record.maxWeight && weight > 0 && reps > record.bestRepsAtMaxWeight) {
    return true;
  }
  return false;
}

export interface AnnualStats {
  year: number;
  totalSessions: number;
  uniqueCheckInDays: number;
  totalCardioMinutes: number;
  totalCardioKm: number;
  totalPRs: number;
  availableYears: number[];
}

export function getAnnualStats(
  sessions: WorkoutSession[],
  year: number,
  currentYear: number = new Date().getFullYear()
): AnnualStats {
  const yearsSet = new Set<number>([currentYear, year]);
  for (const s of sessions) {
    const parsedYear = Number(s.date.slice(0, 4));
    if (Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100) {
      yearsSet.add(parsedYear);
    }
  }
  const availableYears = [...yearsSet].sort((a, b) => b - a);

  const prefix = `${year}-`;
  const yearSessions = sessions.filter((s) => s.date.startsWith(prefix));
  const days = new Set<string>();
  let totalCardioMinutes = 0;
  let totalCardioKm = 0;
  let totalPRs = 0;

  for (const s of yearSessions) {
    days.add(s.date);
    if (s.cardio) {
      totalCardioMinutes += Math.max(0, Number(s.cardio.durationMinutes) || 0);
      totalCardioKm += Math.max(0, Number(s.cardio.distanceKm) || 0);
    }
    for (const ex of s.exercises) {
      if (ex.completed && ex.isPR) {
        totalPRs += 1;
      }
    }
  }

  return {
    year,
    totalSessions: yearSessions.length,
    uniqueCheckInDays: days.size,
    totalCardioMinutes: Math.round(totalCardioMinutes),
    totalCardioKm: Math.round(totalCardioKm * 100) / 100,
    totalPRs,
    availableYears,
  };
}

export interface EvolutionPoint {
  date: string;
  label: string;
  weight: number;
  reps: number;
  isPR: boolean;
}

export interface ExerciseEvolution {
  exerciseName: string;
  points: EvolutionPoint[];
  startEntry: EvolutionPoint | null;
  latestEntry: EvolutionPoint | null;
  weightDelta: number;
  repsDelta: number;
  maxWeight: number;
  prMilestones: EvolutionPoint[];
}

export function getAllTrackedExerciseNames(
  sessions: WorkoutSession[],
  year?: number
): string[] {
  const byNormalized = new Map<string, string>();
  const prefix = year !== undefined ? `${year}-` : null;

  for (const s of sessions) {
    if (prefix && !s.date.startsWith(prefix)) continue;
    for (const ex of s.exercises) {
      if (!ex.completed) continue;
      const norm = normalizeExerciseName(ex.name);
      if (norm && !byNormalized.has(norm)) {
        byNormalized.set(norm, ex.name.trim());
      }
    }
  }

  return [...byNormalized.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function getExerciseEvolution(
  sessions: WorkoutSession[],
  exerciseName: string,
  year?: number
): ExerciseEvolution {
  const targetNorm = normalizeExerciseName(exerciseName);
  const prefix = year !== undefined ? `${year}-` : null;
  const sorted = [...sessions].sort(compareSessionsChronological);

  const points: EvolutionPoint[] = [];
  const prMilestones: EvolutionPoint[] = [];
  let runningMaxWeight = 0;
  let runningBestRepsAtMax = 0;
  let maxWeight = 0;

  for (const s of sorted) {
    if (prefix && !s.date.startsWith(prefix)) continue;
    for (const ex of s.exercises) {
      if (!ex.completed) continue;
      if (ex.weight <= 0 && ex.reps <= 0) continue;
      if (normalizeExerciseName(ex.name) !== targetNorm) continue;

      const isNewRunningMax =
        points.length > 0 &&
        (ex.weight > runningMaxWeight ||
          (ex.weight === runningMaxWeight &&
            ex.weight > 0 &&
            ex.reps > runningBestRepsAtMax));

      const point: EvolutionPoint = {
        date: s.date,
        label: formatShortDatePtBr(s.date),
        weight: ex.weight,
        reps: ex.reps,
        isPR: ex.isPR || isNewRunningMax,
      };
      points.push(point);

      if (ex.weight > maxWeight) maxWeight = ex.weight;
      if (ex.weight > runningMaxWeight) {
        runningMaxWeight = ex.weight;
        runningBestRepsAtMax = ex.reps;
      } else if (ex.weight === runningMaxWeight && ex.reps > runningBestRepsAtMax) {
        runningBestRepsAtMax = ex.reps;
      }

      if (point.isPR) {
        prMilestones.push(point);
      }
    }
  }

  const startEntry = points.length > 0 ? points[0] : null;
  const latestEntry = points.length > 0 ? points[points.length - 1] : null;
  const weightDelta =
    startEntry && latestEntry
      ? Math.round((latestEntry.weight - startEntry.weight) * 100) / 100
      : 0;
  const repsDelta =
    startEntry && latestEntry ? latestEntry.reps - startEntry.reps : 0;

  return {
    exerciseName,
    points,
    startEntry,
    latestEntry,
    weightDelta,
    repsDelta,
    maxWeight,
    prMilestones,
  };
}

export function formatMinutesToHours(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

export function formatWeight(weight: number): string {
  if (!Number.isFinite(weight)) return '0';
  return Number.isInteger(weight) ? String(weight) : String(Math.round(weight * 10) / 10);
}

export interface RoutineCycleStatus {
  completedRoutineIds: string[];
  nextRoutineId: string | null;
  completedCycles: number;
  lastRoutineName: string | null;
}

/**
 * Tracks progress across the user's routines as a flexible cycle (e.g. ABC Push/Pull/Legs)
 * regardless of which weekday each workout happens on. Cardio-only sessions do not disrupt the cycle.
 */
export function getRoutineCycleStatus(
  routines: WorkoutRoutine[],
  sessions: WorkoutSession[]
): RoutineCycleStatus {
  if (routines.length === 0) {
    return {
      completedRoutineIds: [],
      nextRoutineId: null,
      completedCycles: 0,
      lastRoutineName: null,
    };
  }

  const indexById = new Map<string, number>();
  routines.forEach((r, idx) => indexById.set(r.id, idx));

  const sorted = [...sessions].sort(compareSessionsChronological);
  const cycleSet = new Set<string>();
  let completedCycles = 0;
  let lastIndex = -1;
  let lastRoutineName: string | null = null;

  for (const s of sorted) {
    if (!s.routineId || !indexById.has(s.routineId)) continue;
    const idx = indexById.get(s.routineId)!;
    cycleSet.add(s.routineId);
    lastIndex = idx;
    lastRoutineName = s.routineName;

    if (cycleSet.size === routines.length) {
      completedCycles += 1;
      cycleSet.clear();
    }
  }

  let nextRoutineId = routines[0].id;
  if (lastIndex !== -1) {
    for (let offset = 1; offset <= routines.length; offset++) {
      const candidate = routines[(lastIndex + offset) % routines.length];
      if (!cycleSet.has(candidate.id)) {
        nextRoutineId = candidate.id;
        break;
      }
    }
  }

  return {
    completedRoutineIds: [...cycleSet],
    nextRoutineId,
    completedCycles,
    lastRoutineName,
  };
}
