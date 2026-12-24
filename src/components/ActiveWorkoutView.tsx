import {
  Activity,
  Calendar,
  Check,
  Dumbbell,
  Save,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ActiveWorkoutDraft,
  CardioLog,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/workout';
import {
  clampToTodayOrPast,
  formatShortDatePtBr,
  getLocalDateKey,
} from '../lib/date';
import { CARDIO_TYPES } from '../lib/seed';
import {
  detectAutoPR,
  formatWeight,
  getExerciseRecord,
} from '../lib/stats';

interface ActiveWorkoutViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  activeDraft: ActiveWorkoutDraft | null;
  onStartRoutine: (routine: WorkoutRoutine, targetDateKey?: string) => void;
  onStartCardioOnly: (targetDateKey?: string) => void;
  onUpdateDraft: (draft: ActiveWorkoutDraft) => void;
  onFinishWorkout: (cardio?: CardioLog) => void;
  onDiscardWorkout: () => void;
}

function parseNumericInput(raw: string): number {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return 0;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function ActiveWorkoutView({
  routines,
  sessions,
  activeDraft,
  onStartRoutine,
  onStartCardioOnly,
  onUpdateDraft,
  onFinishWorkout,
  onDiscardWorkout,
}: ActiveWorkoutViewProps) {
  const todayKey = getLocalDateKey();
  const [chosenStartDate, setChosenStartDate] = useState<string>(todayKey);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const recordsByIndex = useMemo(() => {
    if (!activeDraft) return [];
    const targetDate = clampToTodayOrPast(activeDraft.date, todayKey);
    return activeDraft.exercises.map((ex) =>
      getExerciseRecord(
        sessions,
        { exerciseId: ex.exerciseId, name: ex.name },
        targetDate
      )
    );
  }, [activeDraft, sessions, todayKey]);

  if (!activeDraft) {
    return (
      <div className="space-y-5 pt-2 safe-content-pb">
        <header>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Execução
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50">
            Iniciar Treino
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Escolha uma ficha para começar ou registre um cardio avulso.
          </p>
        </header>

        <label className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-medium text-zinc-200">
            <Calendar className="h-4 w-4 text-emerald-400" />
            Data do treino
          </span>
          <input
            type="date"
            max={todayKey}
            value={chosenStartDate}
            onChange={(e) => {
              if (e.target.value) {
                setChosenStartDate(clampToTodayOrPast(e.target.value, todayKey));
              }
            }}
            aria-label="Data do treino"
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm font-semibold tabular-nums text-zinc-50 focus:border-emerald-500 focus:outline-none"
          />
        </label>

        <div className="space-y-2.5">
          {routines.map((routine) => (
            <button
              key={routine.id}
              type="button"
              onClick={() => onStartRoutine(routine, chosenStartDate)}
              className="flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-left transition-colors active:border-emerald-500/60 active:bg-zinc-800 touch-manipulation"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-zinc-100">
                    {routine.name}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {routine.exercises.length}{' '}
                    {routine.exercises.length === 1 ? 'exercício' : 'exercícios'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950">
                Iniciar
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => onStartCardioOnly(chosenStartDate)}
            className="flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-left transition-colors active:border-emerald-500/60 active:bg-zinc-800 touch-manipulation"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-emerald-400">
                <Activity className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-zinc-100">
                  Registrar Cardio Avulso
                </p>
                <p className="text-xs text-zinc-400">
                  Tempo, distância e anotações
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200">
              Abrir
            </span>
          </button>
        </div>
      </div>
    );
  }

  const completedCount = activeDraft.exercises.filter((ex) => ex.completed).length;
  const totalExercises = activeDraft.exercises.length;
  const progressPct =
    totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0;
  const draftDateKey = clampToTodayOrPast(activeDraft.date, todayKey);
  const isRetroactive = draftDateKey !== todayKey;

  const handleChangeDraftDate = (rawDate: string) => {
    if (!rawDate) return;
    const nextDate = clampToTodayOrPast(rawDate, todayKey);
    const nextExercises = activeDraft.exercises.map((ex) => {
      if (ex.prManualOverride) return ex;
      const record = getExerciseRecord(
        sessions,
        { exerciseId: ex.exerciseId, name: ex.name },
        nextDate
      );
      return {
        ...ex,
        isPR: detectAutoPR(record, ex.weight, ex.reps),
      };
    });
    onUpdateDraft({
      ...activeDraft,
      date: nextDate,
      exercises: nextExercises,
    });
  };

  const updateExerciseAt = (
    index: number,
    patch: {
      completed?: boolean;
      weight?: number;
      reps?: number;
      toggleManualPR?: boolean;
    }
  ) => {
    setValidationError(null);
    const nextExercises = activeDraft.exercises.map((ex, i) => {
      if (i !== index) return ex;
      const record = recordsByIndex[i];
      const nextWeight = patch.weight !== undefined ? patch.weight : ex.weight;
      const nextReps = patch.reps !== undefined ? patch.reps : ex.reps;
      const nextCompleted =
        patch.completed !== undefined ? patch.completed : ex.completed;

      let nextManualOverride = ex.prManualOverride;
      let nextIsPR = ex.isPR;

      if (patch.toggleManualPR) {
        nextIsPR = !ex.isPR;
        nextManualOverride = true;
      } else if (!nextManualOverride) {
        nextIsPR = record ? detectAutoPR(record, nextWeight, nextReps) : false;
      }

      return {
        ...ex,
        completed: nextCompleted,
        weight: nextWeight,
        reps: nextReps,
        isPR: nextIsPR,
        prManualOverride: nextManualOverride,
      };
    });

    onUpdateDraft({ ...activeDraft, exercises: nextExercises });
  };

  const updateCardio = (patch: Partial<ActiveWorkoutDraft['cardio']>) => {
    setValidationError(null);
    onUpdateDraft({
      ...activeDraft,
      cardio: { ...activeDraft.cardio, ...patch },
    });
  };

  const handleFinish = () => {
    const cardioEnabled = activeDraft.isCardioOnly || activeDraft.cardioEnabled;
    const duration = parseNumericInput(activeDraft.cardio.durationMinutes);
    const distance = parseNumericInput(activeDraft.cardio.distanceKm);
    const cardioType =
      activeDraft.cardio.type === 'Outro'
        ? activeDraft.cardio.customType.trim() || 'Outro'
        : activeDraft.cardio.type;

    const hasCompletedExercise = activeDraft.exercises.some((ex) => ex.completed);
    const hasValidCardio = cardioEnabled && duration > 0;

    if (!hasCompletedExercise && !hasValidCardio) {
      setValidationError(
        activeDraft.isCardioOnly
          ? 'Informe a duração do cardio em minutos para salvar.'
          : 'Marque pelo menos um exercício como concluído ou adicione um cardio com duração.'
      );
      return;
    }

    const cardioLog: CardioLog | undefined = hasValidCardio
      ? {
          type: cardioType,
          durationMinutes: Math.round(duration),
          ...(distance > 0 ? { distanceKm: Math.round(distance * 100) / 100 } : {}),
          ...(activeDraft.cardio.notes.trim()
            ? { notes: activeDraft.cardio.notes.trim() }
            : {}),
        }
      : undefined;

    onFinishWorkout(cardioLog);
  };

  return (
    <div className="safe-workout-pb">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 -mx-4 border-b border-zinc-800/90 bg-zinc-950/95 px-4 pb-3 pt-3 backdrop-blur-md">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-zinc-50">
              {activeDraft.routineName}
            </h1>
            <p className="text-xs text-zinc-400">
              {activeDraft.isCardioOnly
                ? 'Salvo automaticamente'
                : `${completedCount}/${totalExercises} concluídos • salvo automaticamente`}
            </p>
          </div>

          {!confirmDiscard ? (
            <button
              type="button"
              onClick={() => setConfirmDiscard(true)}
              className="flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-400 active:bg-zinc-800 active:text-red-400 touch-manipulation"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Descartar
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="min-h-9 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-300 touch-manipulation"
              >
                Não
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onDiscardWorkout();
                }}
                className="min-h-9 rounded-lg bg-red-500/20 px-2.5 text-xs font-semibold text-red-300 ring-1 ring-red-500/40 touch-manipulation"
              >
                Descartar
              </button>
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <label
            className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors touch-manipulation ${
              isRetroactive
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {isRetroactive
                ? `Retroativo • ${formatShortDatePtBr(draftDateKey)}`
                : `Hoje (${formatShortDatePtBr(draftDateKey)})`}
            </span>
            <input
              type="date"
              max={todayKey}
              value={draftDateKey}
              onChange={(e) => handleChangeDraftDate(e.target.value)}
              aria-label="Alterar data do treino"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>

        {!activeDraft.isCardioOnly && totalExercises > 0 && (
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </header>

      <div className="mt-4 space-y-3">
        {/* Exercises */}
        {!activeDraft.isCardioOnly &&
          activeDraft.exercises.map((ex, index) => {
            const record = recordsByIndex[index];
            const isAutoDetectedPR =
              !ex.prManualOverride && record
                ? detectAutoPR(record, ex.weight, ex.reps)
                : false;
            const showPR = ex.isPR || isAutoDetectedPR;
            const currentGroup = ex.muscleGroup?.trim() || '';
            const prevGroup =
              index > 0 ? activeDraft.exercises[index - 1].muscleGroup?.trim() || '' : '';
            const showGroupHeader =
              currentGroup.length > 0 &&
              currentGroup.toLowerCase() !== prevGroup.toLowerCase();

            return (
              <div key={`${ex.exerciseId}_${index}`} className="space-y-2.5">
                {showGroupHeader && (
                  <h2
                    className={`flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400 ${
                      index > 0 ? 'pt-2' : ''
                    }`}
                  >
                    <span>{currentGroup}</span>
                    <span className="h-px flex-1 bg-zinc-800" />
                  </h2>
                )}
                <article
                  className={`rounded-2xl border p-3.5 transition-colors ${
                    ex.completed
                      ? 'border-zinc-800/80 bg-zinc-900/50'
                      : 'border-zinc-800 bg-zinc-900'
                  }`}
                >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={ex.completed}
                    aria-label={`Marcar ${ex.name} como concluído`}
                    onClick={() =>
                      updateExerciseAt(index, { completed: !ex.completed })
                    }
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 transition-colors touch-manipulation ${
                      ex.completed
                        ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                        : 'border-zinc-600 bg-zinc-950 text-transparent active:border-emerald-500'
                    }`}
                  >
                    <Check className="h-6 w-6" strokeWidth={3} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2
                        className={`text-base font-semibold leading-snug transition-opacity ${
                          ex.completed
                            ? 'text-zinc-400 line-through opacity-70'
                            : 'text-zinc-50'
                        }`}
                      >
                        {ex.name}
                      </h2>

                      <button
                        type="button"
                        onClick={() =>
                          updateExerciseAt(index, { toggleManualPR: true })
                        }
                        aria-pressed={showPR}
                        title="Marcar ou desmarcar Recorde Pessoal (PR)"
                        className={`flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition-colors touch-manipulation ${
                          showPR
                            ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                            : 'border-zinc-700/80 bg-zinc-950/60 text-zinc-500 active:text-amber-300'
                        }`}
                      >
                        <Trophy className="h-3.5 w-3.5" />
                        PR
                      </button>
                    </div>

                    <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-zinc-400">
                      {(ex.targetSets || ex.targetReps) && (
                        <span>
                          Meta: {ex.targetSets ?? '-'}× {ex.targetReps ?? '-'}
                        </span>
                      )}
                      {record?.hasHistory && (
                        <span className="tabular-nums text-zinc-500">
                          Último: {formatWeight(record.lastWeight ?? 0)}kg ×{' '}
                          {record.lastReps ?? 0}
                          {record.maxWeight > 0 && (
                            <> • Recorde: {formatWeight(record.maxWeight)}kg</>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Weight & Reps Inputs */}
                <div
                  className={`mt-3 grid grid-cols-2 gap-2.5 transition-opacity ${
                    ex.completed ? 'opacity-70' : ''
                  }`}
                >
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                      Carga (kg)
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.5"
                      placeholder="0"
                      value={ex.weight > 0 ? ex.weight : ''}
                      onChange={(e) =>
                        updateExerciseAt(index, {
                          weight: parseNumericInput(e.target.value),
                        })
                      }
                      className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base font-semibold tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                      Reps
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      placeholder="0"
                      value={ex.reps > 0 ? ex.reps : ''}
                      onChange={(e) =>
                        updateExerciseAt(index, {
                          reps: Math.round(parseNumericInput(e.target.value)),
                        })
                      }
                      className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base font-semibold tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                    />
                  </label>
                </div>
                </article>
              </div>
            );
          })}

        {/* Cardio Section */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-emerald-400">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-zinc-100">
                  {activeDraft.isCardioOnly ? 'Detalhes do Cardio' : 'Cardio (opcional)'}
                </h2>
                <p className="text-xs text-zinc-400">
                  {activeDraft.isCardioOnly
                    ? 'Registre tempo, distância e observações'
                    : 'Adicionar cardio ao final deste treino'}
                </p>
              </div>
            </div>

            {!activeDraft.isCardioOnly && (
              <button
                type="button"
                role="switch"
                aria-checked={activeDraft.cardioEnabled}
                onClick={() =>
                  onUpdateDraft({
                    ...activeDraft,
                    cardioEnabled: !activeDraft.cardioEnabled,
                  })
                }
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors touch-manipulation ${
                  activeDraft.cardioEnabled ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 h-6 w-6 rounded-full bg-zinc-950 transition-transform ${
                    activeDraft.cardioEnabled ? 'left-7' : 'left-1'
                  }`}
                />
              </button>
            )}
          </div>

          {(activeDraft.isCardioOnly || activeDraft.cardioEnabled) && (
            <div className="mt-4 space-y-3.5">
              <div>
                <span className="mb-2 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                  Tipo de cardio
                </span>
                <div className="flex flex-wrap gap-2">
                  {CARDIO_TYPES.map((type) => {
                    const active = activeDraft.cardio.type === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => updateCardio({ type })}
                        className={`min-h-10 rounded-xl border px-3 text-sm font-medium transition-colors touch-manipulation ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                            : 'border-zinc-700 bg-zinc-950 text-zinc-300 active:bg-zinc-800'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>

                {activeDraft.cardio.type === 'Outro' && (
                  <input
                    type="text"
                    placeholder="Qual cardio? (ex: Remo, Elíptico)"
                    value={activeDraft.cardio.customType}
                    onChange={(e) => updateCardio({ customType: e.target.value })}
                    className="mt-2.5 h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-50 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                    Tempo (min)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder="30"
                    value={activeDraft.cardio.durationMinutes}
                    onChange={(e) =>
                      updateCardio({ durationMinutes: e.target.value })
                    }
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base font-semibold tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                    Distância (km)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    placeholder="Opcional"
                    value={activeDraft.cardio.distanceKm}
                    onChange={(e) => updateCardio({ distanceKm: e.target.value })}
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base font-semibold tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                  Intensidade / Calorias / Notas (opcional)
                </span>
                <input
                  type="text"
                  placeholder="Ex: Inclinação 6%, 240 kcal"
                  value={activeDraft.cardio.notes}
                  onChange={(e) => updateCardio({ notes: e.target.value })}
                  className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-50 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
              </label>
            </div>
          )}
        </section>

        {validationError && (
          <p
            role="alert"
            className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-200"
          >
            {validationError}
          </p>
        )}
      </div>

      {/* Fixed bottom save bar */}
      <div className="fixed inset-x-0 z-30 safe-bottom-bar">
        <div className="mx-auto max-w-md px-4">
          <button
            type="button"
            onClick={handleFinish}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-base font-bold text-zinc-950 shadow-xl shadow-black/60 transition-colors active:bg-emerald-400 touch-manipulation"
          >
            <Save className="h-5 w-5" />
            {isRetroactive
              ? `Salvar Treino (${formatShortDatePtBr(draftDateKey)})`
              : 'Finalizar e Salvar Treino'}
          </button>
        </div>
      </div>
    </div>
  );
}
