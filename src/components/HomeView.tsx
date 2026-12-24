import {
  Activity,
  Check,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  Plus,
  Repeat,
  Settings,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ActiveWorkoutDraft,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/workout';
import {
  formatFullDatePtBr,
  getCurrentWeekDays,
  getLocalDateKey,
} from '../lib/date';
import { getRoutineMuscleGroups } from '../lib/seed';
import { formatMinutesToHours, getRoutineCycleStatus } from '../lib/stats';

interface HomeViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  activeDraft: ActiveWorkoutDraft | null;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onStartCardioOnly: () => void;
  onContinueWorkout: () => void;
  onOpenBackup: () => void;
  onGoToRoutines: () => void;
}

const CARDIO_ONLY_OPTION = '__cardio_only__';

function getShortCycleLabel(routineName: string, index: number): string {
  const match = /\bTreino\s+([A-Z0-9]+)\b/i.exec(routineName);
  if (match) return match[1].toUpperCase();
  return String.fromCharCode(65 + (index % 26));
}

export function HomeView({
  routines,
  sessions,
  activeDraft,
  onStartRoutine,
  onStartCardioOnly,
  onContinueWorkout,
  onOpenBackup,
  onGoToRoutines,
}: HomeViewProps) {
  const todayKey = getLocalDateKey();
  const cycleStatus = useMemo(
    () => getRoutineCycleStatus(routines, sessions),
    [routines, sessions]
  );

  // null means "follow the suggested next routine in the cycle"
  const [manualSelectedId, setManualSelectedId] = useState<string | null>(null);

  const effectiveSelectedId = useMemo(() => {
    if (manualSelectedId === CARDIO_ONLY_OPTION) return CARDIO_ONLY_OPTION;
    if (manualSelectedId && routines.some((r) => r.id === manualSelectedId)) {
      return manualSelectedId;
    }
    return cycleStatus.nextRoutineId ?? routines[0]?.id ?? CARDIO_ONLY_OPTION;
  }, [routines, manualSelectedId, cycleStatus.nextRoutineId]);

  const completedInCycleSet = useMemo(
    () => new Set(cycleStatus.completedRoutineIds),
    [cycleStatus.completedRoutineIds]
  );

  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const sessionDates = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const s of sessions) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [sessions]);

  const trainedDaysThisWeek = useMemo(
    () => weekDays.filter((d) => sessionDates.has(d.dateKey)).length,
    [weekDays, sessionDates]
  );

  const todaySessions = sessionDates.get(todayKey) ?? [];
  const todayPRCount = todaySessions.reduce(
    (sum, s) => sum + s.exercises.filter((ex) => ex.completed && ex.isPR).length,
    0
  );
  const todayCardioMinutes = todaySessions.reduce(
    (sum, s) => sum + (s.cardio?.durationMinutes ?? 0),
    0
  );

  const draftCompletedCount = activeDraft
    ? activeDraft.exercises.filter((ex) => ex.completed).length
    : 0;

  const handlePrimaryStart = () => {
    if (effectiveSelectedId === CARDIO_ONLY_OPTION) {
      onStartCardioOnly();
      return;
    }
    const chosen = routines.find((r) => r.id === effectiveSelectedId);
    if (chosen) {
      onStartRoutine(chosen);
    } else {
      onStartCardioOnly();
    }
  };

  return (
    <div className="space-y-5 safe-content-pb">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 pt-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            {formatFullDatePtBr(todayKey)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50">
            Check-in do Dia
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenBackup}
          aria-label="Backup e configurações"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition-colors active:bg-zinc-800 touch-manipulation"
        >
          <Settings className="h-5 w-5" />
        </button>
      </header>

      {/* Weekly Mini-Calendar */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
            <Flame className="h-4 w-4 text-emerald-400" />
            <span>Resumo da semana</span>
          </div>
          <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-zinc-200">
            {trainedDaysThisWeek}{' '}
            {trainedDaysThisWeek === 1 ? 'dia treinado' : 'dias treinados'}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const trained = sessionDates.has(day.dateKey);
            return (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`text-[11px] font-medium ${
                    day.isToday ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors ${
                    trained
                      ? 'bg-emerald-500 text-zinc-950'
                      : day.isToday
                        ? 'border-2 border-emerald-500/80 bg-zinc-950 text-zinc-100'
                        : 'border border-zinc-800 bg-zinc-950/60 text-zinc-400'
                  }`}
                >
                  {day.dayNumber}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Today Completed Banner */}
      {todaySessions.length > 0 && (
        <section className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-emerald-300">
                Treino de hoje concluído!
              </p>
              <p className="mt-0.5 text-sm text-zinc-200">
                {todaySessions.map((s) => s.routineName).join(' • ')}
              </p>
              {(todayPRCount > 0 || todayCardioMinutes > 0) && (
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {todayPRCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-medium text-amber-300">
                      <Trophy className="h-3 w-3" />
                      {todayPRCount} {todayPRCount === 1 ? 'PR' : 'PRs'}
                    </span>
                  )}
                  {todayCardioMinutes > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900/70 px-2.5 py-0.5 font-medium text-zinc-200">
                      <Activity className="h-3 w-3 text-emerald-400" />
                      Cardio: {formatMinutesToHours(todayCardioMinutes)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Active Draft Resume CTA */}
      {activeDraft && (
        <section className="rounded-2xl border border-emerald-500/40 bg-zinc-900 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Em andamento
              </p>
              <h2 className="mt-0.5 truncate text-base font-bold text-zinc-50">
                {activeDraft.routineName}
              </h2>
              <p className="text-xs text-zinc-400">
                {activeDraft.isCardioOnly
                  ? 'Sessão de cardio avulso'
                  : `${draftCompletedCount}/${activeDraft.exercises.length} exercícios concluídos`}
              </p>
            </div>
            <button
              type="button"
              onClick={onContinueWorkout}
              className="flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 transition-colors active:bg-emerald-400 touch-manipulation"
            >
              <Play className="h-4 w-4 fill-current" />
              Continuar
            </button>
          </div>
        </section>
      )}

      {/* Routine Selection + Cycle Progress + Check-in Action */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            {todaySessions.length > 0 ? 'Registrar outro treino' : 'Escolha a ficha de hoje'}
          </h2>
          <button
            type="button"
            onClick={onGoToRoutines}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 active:text-emerald-300 touch-manipulation"
          >
            Gerenciar
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Flexible ABC Cycle Progress Strip */}
        {routines.length > 0 && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                <Repeat className="h-3.5 w-3.5 text-emerald-400" />
                <span>Ciclo atual</span>
              </div>
              <span className="text-[11px] font-medium text-zinc-400">
                {cycleStatus.completedCycles > 0
                  ? `${cycleStatus.completedCycles} ${cycleStatus.completedCycles === 1 ? 'ciclo completo' : 'ciclos completos'}`
                  : 'Sem dia fixo — complete no seu ritmo'}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {routines.map((routine, idx) => {
                const done = completedInCycleSet.has(routine.id);
                const isNext = cycleStatus.nextRoutineId === routine.id;
                const label = getShortCycleLabel(routine.name, idx);
                return (
                  <button
                    key={routine.id}
                    type="button"
                    onClick={() => setManualSelectedId(routine.id)}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors touch-manipulation ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : isNext
                          ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    {done && <Check className="h-3 w-3" strokeWidth={3} />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          {routines.map((routine) => {
            const isSelected = effectiveSelectedId === routine.id;
            const isDoneInCycle = completedInCycleSet.has(routine.id);
            const isNext = cycleStatus.nextRoutineId === routine.id;
            const groups = getRoutineMuscleGroups(routine);
            return (
              <button
                key={routine.id}
                type="button"
                onClick={() => setManualSelectedId(routine.id)}
                className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors touch-manipulation ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10 text-zinc-50'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-200 active:bg-zinc-800'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isSelected
                        ? 'bg-emerald-500 text-zinc-950'
                        : isDoneInCycle
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {isDoneInCycle && !isSelected ? (
                      <Check className="h-5 w-5" strokeWidth={2.6} />
                    ) : (
                      <Dumbbell className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-semibold">{routine.name}</p>
                      {isNext && (
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                          Próximo
                        </span>
                      )}
                      {isDoneInCycle && (
                        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                          Feito no ciclo
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {routine.exercises.length}{' '}
                      {routine.exercises.length === 1 ? 'exercício' : 'exercícios'}
                      {groups.length > 0 && <> • {groups.join(', ')}</>}
                    </p>
                  </div>
                </div>
                <div
                  className={`h-5 w-5 shrink-0 rounded-full border-2 transition-colors ${
                    isSelected
                      ? 'border-emerald-400 bg-emerald-400 shadow-[inset_0_0_0_3px_#09090b]'
                      : 'border-zinc-600'
                  }`}
                />
              </button>
            );
          })}

          {routines.length === 0 && (
            <button
              type="button"
              onClick={onGoToRoutines}
              className="flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/50 p-4 text-sm font-medium text-zinc-300 active:bg-zinc-800 touch-manipulation"
            >
              <Plus className="h-4 w-4 text-emerald-400" />
              Criar minha primeira ficha de treino
            </button>
          )}

          {/* Cardio-only option */}
          <button
            type="button"
            onClick={() => setManualSelectedId(CARDIO_ONLY_OPTION)}
            className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors touch-manipulation ${
              effectiveSelectedId === CARDIO_ONLY_OPTION
                ? 'border-emerald-500 bg-emerald-500/10 text-zinc-50'
                : 'border-zinc-800 bg-zinc-900 text-zinc-200 active:bg-zinc-800'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  effectiveSelectedId === CARDIO_ONLY_OPTION
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                <Activity className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">Apenas Cardio</p>
                <p className="text-xs text-zinc-400">
                  Esteira, bicicleta, escada, caminhada...
                </p>
              </div>
            </div>
            <div
              className={`h-5 w-5 shrink-0 rounded-full border-2 transition-colors ${
                effectiveSelectedId === CARDIO_ONLY_OPTION
                  ? 'border-emerald-400 bg-emerald-400 shadow-[inset_0_0_0_3px_#09090b]'
                  : 'border-zinc-600'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrimaryStart}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-base font-bold text-zinc-950 shadow-lg shadow-emerald-950/50 transition-colors active:bg-emerald-400 touch-manipulation"
        >
          <Play className="h-5 w-5 fill-current" />
          Fazer Check-in / Iniciar Treino
        </button>
      </section>
    </div>
  );
}
