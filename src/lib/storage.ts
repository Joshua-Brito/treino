import type {
  ActiveWorkoutDraft,
  AppBackupData,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/workout';
import { getLocalDateKey } from './date';
import {
  LEGACY_PLACEHOLDER_ROUTINE_IDS,
  createSeedRoutines,
} from './seed';

const KEYS = {
  initialized: 'treino_app_initialized_v1',
  routines: 'treino_app_routines_v1',
  sessions: 'treino_app_sessions_v1',
  activeDraft: 'treino_app_active_draft_v1',
  lastBackup: 'treino_app_last_backup_v1',
} as const;

export interface LoadedAppState {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  activeDraft: ActiveWorkoutDraft | null;
  lastBackupAt: string | null;
}

export interface StorageSaveResult {
  ok: boolean;
  error?: string;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): StorageSaveResult {
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Não foi possível salvar no armazenamento local.';
    return { ok: false, error: message };
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function loadInitialState(): LoadedAppState {
  const initialized = safeGet(KEYS.initialized) === 'true';

  if (!initialized) {
    const seedRoutines = createSeedRoutines();
    safeSet(KEYS.routines, JSON.stringify(seedRoutines));
    safeSet(KEYS.sessions, JSON.stringify([]));
    safeSet(KEYS.initialized, 'true');
    return {
      routines: seedRoutines,
      sessions: [],
      activeDraft: null,
      lastBackupAt: null,
    };
  }

  let routines: WorkoutRoutine[] = [];
  let sessions: WorkoutSession[] = [];
  let activeDraft: ActiveWorkoutDraft | null = null;

  try {
    const raw = safeGet(KEYS.routines);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) routines = parsed;
    }
  } catch {
    routines = [];
  }

  // Migrate old placeholder example routines automatically to official ABC routines
  if (
    routines.length > 0 &&
    routines.every((r) => LEGACY_PLACEHOLDER_ROUTINE_IDS.has(r.id))
  ) {
    routines = createSeedRoutines();
    safeSet(KEYS.routines, JSON.stringify(routines));
  }

  try {
    const raw = safeGet(KEYS.sessions);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) sessions = parsed;
    }
  } catch {
    sessions = [];
  }

  try {
    const raw = safeGet(KEYS.activeDraft);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && typeof parsed.date === 'string') {
        activeDraft = parsed as ActiveWorkoutDraft;
      }
    }
  } catch {
    activeDraft = null;
  }

  return {
    routines,
    sessions,
    activeDraft,
    lastBackupAt: safeGet(KEYS.lastBackup),
  };
}

export function saveRoutines(routines: WorkoutRoutine[]): StorageSaveResult {
  safeSet(KEYS.initialized, 'true');
  return safeSet(KEYS.routines, JSON.stringify(routines));
}

export function saveSessions(sessions: WorkoutSession[]): StorageSaveResult {
  return safeSet(KEYS.sessions, JSON.stringify(sessions));
}

export function saveActiveDraft(draft: ActiveWorkoutDraft | null): StorageSaveResult {
  if (!draft) {
    safeRemove(KEYS.activeDraft);
    return { ok: true };
  }
  return safeSet(KEYS.activeDraft, JSON.stringify(draft));
}

export function clearActiveDraft(): void {
  safeRemove(KEYS.activeDraft);
}

export function saveLastBackupTimestamp(isoTimestamp: string): StorageSaveResult {
  return safeSet(KEYS.lastBackup, isoTimestamp);
}

export function buildBackupPayload(
  routines: WorkoutRoutine[],
  sessions: WorkoutSession[]
): AppBackupData {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    routines,
    sessions,
  };
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export type BackupValidationResult =
  | { ok: true; data: AppBackupData }
  | { ok: false; error: string };

export function parseAndValidateBackup(rawJson: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'O arquivo não contém um JSON válido.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Formato de backup inválido.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.routines) || !Array.isArray(obj.sessions)) {
    return {
      ok: false,
      error: 'O backup precisa conter as listas "routines" e "sessions".',
    };
  }

  for (let i = 0; i < obj.routines.length; i++) {
    const r = obj.routines[i] as Record<string, unknown>;
    if (!r || typeof r !== 'object' || !isNonEmptyString(r.id) || !isNonEmptyString(r.name)) {
      return { ok: false, error: `Ficha inválida na posição ${i + 1}.` };
    }
    if (!Array.isArray(r.exercises)) {
      return { ok: false, error: `Lista de exercícios inválida na ficha "${r.name}".` };
    }
    for (let j = 0; j < r.exercises.length; j++) {
      const ex = r.exercises[j] as Record<string, unknown>;
      if (
        !ex ||
        typeof ex !== 'object' ||
        !isNonEmptyString(ex.id) ||
        !isNonEmptyString(ex.name) ||
        (ex.muscleGroup !== undefined && typeof ex.muscleGroup !== 'string') ||
        typeof ex.targetSets !== 'number' ||
        !Number.isFinite(ex.targetSets) ||
        typeof ex.targetReps !== 'string'
      ) {
        return {
          ok: false,
          error: `Exercício inválido na ficha "${r.name}" (item ${j + 1}).`,
        };
      }
    }
  }

  for (let i = 0; i < obj.sessions.length; i++) {
    const s = obj.sessions[i] as Record<string, unknown>;
    if (
      !s ||
      typeof s !== 'object' ||
      !isNonEmptyString(s.id) ||
      !isValidDateKey(s.date) ||
      !isNonEmptyString(s.routineName) ||
      !Array.isArray(s.exercises) ||
      typeof s.completedAt !== 'string'
    ) {
      return { ok: false, error: `Sessão de treino inválida na posição ${i + 1}.` };
    }
    for (let j = 0; j < s.exercises.length; j++) {
      const ex = s.exercises[j] as Record<string, unknown>;
      if (
        !ex ||
        typeof ex !== 'object' ||
        typeof ex.exerciseId !== 'string' ||
        !isNonEmptyString(ex.name) ||
        (ex.muscleGroup !== undefined && typeof ex.muscleGroup !== 'string') ||
        typeof ex.completed !== 'boolean' ||
        typeof ex.weight !== 'number' ||
        !Number.isFinite(ex.weight) ||
        typeof ex.reps !== 'number' ||
        !Number.isFinite(ex.reps) ||
        typeof ex.isPR !== 'boolean'
      ) {
        return {
          ok: false,
          error: `Exercício inválido no histórico de ${s.date} (item ${j + 1}).`,
        };
      }
    }
    if (s.cardio !== undefined) {
      const c = s.cardio as Record<string, unknown>;
      if (
        !c ||
        typeof c !== 'object' ||
        !isNonEmptyString(c.type) ||
        typeof c.durationMinutes !== 'number' ||
        !Number.isFinite(c.durationMinutes)
      ) {
        return {
          ok: false,
          error: `Registro de cardio inválido no histórico de ${s.date}.`,
        };
      }
    }
  }

  return {
    ok: true,
    data: {
      version: 1,
      exportedAt:
        typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      routines: obj.routines as WorkoutRoutine[],
      sessions: obj.sessions as WorkoutSession[],
    },
  };
}

export function downloadBackupJson(
  routines: WorkoutRoutine[],
  sessions: WorkoutSession[]
): string {
  const payload = buildBackupPayload(routines, sessions);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `treino-backup-${getLocalDateKey()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return payload.exportedAt;
}

export function getStorageUsageBytes(): number {
  let total = 0;
  try {
    for (const key of Object.values(KEYS)) {
      const val = window.localStorage.getItem(key);
      if (val) total += (key.length + val.length) * 2;
    }
  } catch {
    return 0;
  }
  return total;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
