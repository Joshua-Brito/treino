export interface ExerciseTemplate {
  id: string;
  name: string;
  muscleGroup?: string;
  targetSets: number;
  targetReps: string; // ex: "8-12"
}

export interface WorkoutRoutine {
  id: string;
  name: string; // ex: "Treino A - Superiores"
  exercises: ExerciseTemplate[];
}

export interface CompletedExercise {
  exerciseId: string;
  name: string;
  muscleGroup?: string;
  targetSets?: number;
  targetReps?: string;
  completed: boolean;
  weight: number; // maior peso do dia ou por série (kg)
  reps: number;   // repetições feitas
  isPR: boolean;  // true se bateu recorde
  prManualOverride?: boolean;
}

export interface CardioLog {
  type: string;
  durationMinutes: number;
  distanceKm?: number;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // local ISO YYYY-MM-DD
  routineId?: string;
  routineName: string;
  exercises: CompletedExercise[];
  cardio?: CardioLog;
  completedAt: string;
}

export interface ActiveCardioDraft {
  type: string;
  customType: string;
  durationMinutes: string;
  distanceKm: string;
  notes: string;
}

export interface ActiveWorkoutDraft {
  date: string; // local YYYY-MM-DD
  routineId?: string;
  routineName: string;
  isCardioOnly?: boolean;
  exercises: CompletedExercise[];
  cardioEnabled: boolean;
  cardio: ActiveCardioDraft;
  startedAt: string;
}

export interface AppBackupData {
  version: 1;
  exportedAt: string;
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
}

export type TabKey = 'home' | 'workout' | 'history' | 'routines';
