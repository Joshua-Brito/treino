import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveWorkoutDraft,
  AppBackupData,
  CardioLog,
  CompletedExercise,
  TabKey,
  WorkoutRoutine,
  WorkoutSession,
} from './types/workout';
import {
  clampToTodayOrPast,
  formatShortDatePtBr,
  getLocalDateKey,
} from './lib/date';
import { createId } from './lib/id';
import { createSeedRoutines } from './lib/seed';
import { detectAutoPR, getExerciseRecord } from './lib/stats';
import {
  clearActiveDraft,
  loadInitialState,
  saveActiveDraft,
  saveLastBackupTimestamp,
  saveRoutines,
  saveSessions,
} from './lib/storage';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { BackupModal } from './components/BackupModal';
import { BottomNav } from './components/BottomNav';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { RoutinesView } from './components/RoutinesView';

export function App() {
  const initialRef = useRef<ReturnType<typeof loadInitialState> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadInitialState();
  }

  const [routines, setRoutines] = useState<WorkoutRoutine[]>(
    () => initialRef.current!.routines
  );
  const [sessions, setSessions] = useState<WorkoutSession[]>(
    () => initialRef.current!.sessions
  );
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(
    () => initialRef.current!.activeDraft
  );
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(
    () => initialRef.current!.lastBackupAt
  );
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [backupOpen, setBackupOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [activeTab]);

  // Immediate persistence wrappers
  const handleSaveRoutines = useCallback(
    (next: WorkoutRoutine[]) => {
      setRoutines(next);
      const res = saveRoutines(next);
      if (!res.ok) showToast('Erro ao salvar fichas localmente.');
    },
    [showToast]
  );

  const handleUpdateDraft = useCallback(
    (next: ActiveWorkoutDraft) => {
      setActiveDraft(next);
      const res = saveActiveDraft(next);
      if (!res.ok) showToast('Erro ao salvar progresso localmente.');
    },
    [showToast]
  );

  const handleStartRoutine = useCallback(
    (routine: WorkoutRoutine, targetDateKey?: string) => {
      const date = clampToTodayOrPast(targetDateKey ?? getLocalDateKey());
      const exercises: CompletedExercise[] = routine.exercises.map((ex) => {
        const record = getExerciseRecord(
          sessions,
          { exerciseId: ex.id, name: ex.name },
          date
        );
        return {
          exerciseId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          targetSets: ex.targetSets,
          targetReps: ex.targetReps,
          completed: false,
          weight: record.lastWeight ?? 0,
          reps: record.lastReps ?? 0,
          isPR: false,
          prManualOverride: false,
        };
      });

      const draft: ActiveWorkoutDraft = {
        date,
        routineId: routine.id,
        routineName: routine.name,
        isCardioOnly: false,
        exercises,
        cardioEnabled: false,
        cardio: {
          type: 'Esteira',
          customType: '',
          durationMinutes: '',
          distanceKm: '',
          notes: '',
        },
        startedAt: new Date().toISOString(),
      };

      handleUpdateDraft(draft);
      setActiveTab('workout');
    },
    [sessions, handleUpdateDraft]
  );

  const handleStartCardioOnly = useCallback(
    (targetDateKey?: string) => {
      const date = clampToTodayOrPast(targetDateKey ?? getLocalDateKey());
      const draft: ActiveWorkoutDraft = {
        date,
        routineName: 'Cardio Avulso',
        isCardioOnly: true,
        exercises: [],
        cardioEnabled: true,
        cardio: {
          type: 'Esteira',
          customType: '',
          durationMinutes: '',
          distanceKm: '',
          notes: '',
        },
        startedAt: new Date().toISOString(),
      };

      handleUpdateDraft(draft);
      setActiveTab('workout');
    },
    [handleUpdateDraft]
  );

  const handleFinishWorkout = useCallback(
    (cardio?: CardioLog) => {
      if (!activeDraft) return;

      const todayKey = getLocalDateKey();
      const sessionDate = clampToTodayOrPast(activeDraft.date, todayKey);

      const finalizedExercises: CompletedExercise[] = activeDraft.exercises
        .filter((ex) => ex.completed)
        .map((ex) => {
          const record = getExerciseRecord(
            sessions,
            { exerciseId: ex.exerciseId, name: ex.name },
            sessionDate
          );
          const isPR = ex.prManualOverride
            ? ex.isPR
            : detectAutoPR(record, ex.weight, ex.reps);

          return {
            exerciseId: ex.exerciseId,
            name: ex.name,
            muscleGroup: ex.muscleGroup,
            targetSets: ex.targetSets,
            targetReps: ex.targetReps,
            completed: true,
            weight: ex.weight,
            reps: ex.reps,
            isPR,
          };
        });

      const routineName =
        activeDraft.isCardioOnly && cardio
          ? `Cardio — ${cardio.type}`
          : activeDraft.routineName;

      const session: WorkoutSession = {
        id: createId('session'),
        date: sessionDate,
        routineId: activeDraft.routineId,
        routineName,
        exercises: finalizedExercises,
        ...(cardio ? { cardio } : {}),
        completedAt: new Date().toISOString(),
      };

      const nextSessions = [session, ...sessions];
      setSessions(nextSessions);
      const res = saveSessions(nextSessions);
      clearActiveDraft();
      setActiveDraft(null);
      setActiveTab('home');

      if (!res.ok) {
        showToast('Treino finalizado, mas houve erro ao gravar.');
      } else {
        const prCount = finalizedExercises.filter((ex) => ex.isPR).length;
        const baseMsg =
          sessionDate === todayKey
            ? 'Treino salvo!'
            : `Treino de ${formatShortDatePtBr(sessionDate)} salvo!`;
        showToast(
          prCount > 0
            ? `${baseMsg} 🏆 ${prCount} ${prCount === 1 ? 'PR batido' : 'PRs batidos'}`
            : baseMsg === 'Treino salvo!'
              ? 'Treino salvo com sucesso!'
              : baseMsg
        );
      }
    },
    [activeDraft, sessions, showToast]
  );

  const handleDiscardWorkout = useCallback(() => {
    clearActiveDraft();
    setActiveDraft(null);
    showToast('Treino em andamento descartado.');
  }, [showToast]);

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      const nextSessions = sessions.filter((s) => s.id !== sessionId);
      setSessions(nextSessions);
      saveSessions(nextSessions);
      showToast('Registro excluído.');
    },
    [sessions, showToast]
  );

  const handleExportDone = useCallback(
    (isoTimestamp: string) => {
      setLastBackupAt(isoTimestamp);
      saveLastBackupTimestamp(isoTimestamp);
      showToast('Backup JSON exportado!');
    },
    [showToast]
  );

  const handleImportBackup = useCallback(
    (data: AppBackupData) => {
      setRoutines(data.routines);
      setSessions(data.sessions);
      saveRoutines(data.routines);
      saveSessions(data.sessions);
      clearActiveDraft();
      setActiveDraft(null);
      showToast('Backup restaurado com sucesso!');
    },
    [showToast]
  );

  const handleRestoreSeedRoutines = useCallback(() => {
    const official = createSeedRoutines();
    handleSaveRoutines(official);
    showToast('Treino oficial ABC restaurado!');
  }, [handleSaveRoutines, showToast]);

  const handleClearAllData = useCallback(() => {
    setRoutines([]);
    setSessions([]);
    setActiveDraft(null);
    saveRoutines([]);
    saveSessions([]);
    clearActiveDraft();
    showToast('Todos os dados foram apagados.');
  }, [showToast]);

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-50">
      <main className="mx-auto min-h-dvh w-full max-w-md px-4 pt-3">
        {activeTab === 'home' && (
          <HomeView
            routines={routines}
            sessions={sessions}
            activeDraft={activeDraft}
            onStartRoutine={handleStartRoutine}
            onStartCardioOnly={handleStartCardioOnly}
            onContinueWorkout={() => setActiveTab('workout')}
            onOpenBackup={() => setBackupOpen(true)}
            onGoToRoutines={() => setActiveTab('routines')}
          />
        )}

        {activeTab === 'workout' && (
          <ActiveWorkoutView
            routines={routines}
            sessions={sessions}
            activeDraft={activeDraft}
            onStartRoutine={handleStartRoutine}
            onStartCardioOnly={handleStartCardioOnly}
            onUpdateDraft={handleUpdateDraft}
            onFinishWorkout={handleFinishWorkout}
            onDiscardWorkout={handleDiscardWorkout}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            routines={routines}
            sessions={sessions}
            onStartRoutine={handleStartRoutine}
            onStartCardioOnly={handleStartCardioOnly}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {activeTab === 'routines' && (
          <RoutinesView
            routines={routines}
            onSaveRoutines={handleSaveRoutines}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        hasActiveWorkout={Boolean(activeDraft)}
      />

      <BackupModal
        isOpen={backupOpen}
        routines={routines}
        sessions={sessions}
        lastBackupAt={lastBackupAt}
        onClose={() => setBackupOpen(false)}
        onExportDone={handleExportDone}
        onImportBackup={handleImportBackup}
        onRestoreSeedRoutines={handleRestoreSeedRoutines}
        onClearAllData={handleClearAllData}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4"
        >
          <div className="max-w-sm rounded-full border border-emerald-500/40 bg-zinc-900/95 px-4 py-2 text-center text-sm font-medium text-emerald-300 shadow-lg backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
