import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { WorkoutRoutine, WorkoutSession } from '../types/workout';
import {
  WEEKDAYS_SHORT_MON_FIRST,
  formatFullDatePtBr,
  formatMonthYearPtBr,
  formatShortDatePtBr,
  getLocalDateKey,
  getMonthCalendarGrid,
} from '../lib/date';
import {
  formatMinutesToHours,
  formatWeight,
  getAllTrackedExerciseNames,
  getAnnualStats,
  getExerciseEvolution,
} from '../lib/stats';

interface HistoryViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  onStartRoutine: (routine: WorkoutRoutine, targetDateKey?: string) => void;
  onStartCardioOnly: (targetDateKey?: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

type HistoryTab = 'calendar' | 'retrospective';

export function HistoryView({
  routines,
  sessions,
  onStartRoutine,
  onStartCardioOnly,
  onDeleteSession,
}: HistoryViewProps) {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const [subTab, setSubTab] = useState<HistoryTab>('calendar');
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showRetroPicker, setShowRetroPicker] = useState(false);

  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedExercise, setSelectedExercise] = useState<string>('');

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const s of sessions) {
      const arr = map.get(s.date) ?? [];
      arr.push(s);
      map.set(s.date, arr);
    }
    return map;
  }, [sessions]);

  const calendarCells = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
  const monthSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date.startsWith(monthPrefix))
        .sort((a, b) => b.date.localeCompare(a.date) || b.completedAt.localeCompare(a.completedAt)),
    [sessions, monthPrefix]
  );

  const selectedDaySessions = sessionsByDate.get(selectedDateKey) ?? [];

  const annualStats = useMemo(
    () => getAnnualStats(sessions, selectedYear),
    [sessions, selectedYear]
  );

  const trackedExercises = useMemo(
    () => getAllTrackedExerciseNames(sessions, selectedYear),
    [sessions, selectedYear]
  );

  const effectiveExercise = useMemo(() => {
    if (trackedExercises.includes(selectedExercise)) return selectedExercise;
    return trackedExercises[0] ?? '';
  }, [trackedExercises, selectedExercise]);

  const evolution = useMemo(
    () =>
      effectiveExercise
        ? getExerciseEvolution(sessions, effectiveExercise, selectedYear)
        : null,
    [sessions, effectiveExercise, selectedYear]
  );

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const renderSessionCard = (session: WorkoutSession) => {
    const completedExercises = session.exercises.filter((ex) => ex.completed);
    const prCount = completedExercises.filter((ex) => ex.isPR).length;

    return (
      <article
        key={session.id}
        className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-400">
              {formatFullDatePtBr(session.date)}
            </p>
            <h3 className="mt-0.5 truncate text-base font-bold text-zinc-50">
              {session.routineName}
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {prCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                <Trophy className="h-3 w-3" />
                {prCount}
              </span>
            )}
            {confirmDeleteId === session.id ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="min-h-8 rounded-lg border border-zinc-700 bg-zinc-950 px-2 text-xs text-zinc-300 touch-manipulation"
                >
                  Não
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSession(session.id);
                    setConfirmDeleteId(null);
                  }}
                  className="min-h-8 rounded-lg bg-red-500/20 px-2 text-xs font-semibold text-red-300 ring-1 ring-red-500/40 touch-manipulation"
                >
                  Apagar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(session.id)}
                aria-label="Excluir registro de treino"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 active:bg-zinc-800 active:text-red-400 touch-manipulation"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {completedExercises.length > 0 && (
          <ul className="mt-3 space-y-1.5 border-t border-zinc-800/80 pt-3">
            {completedExercises.map((ex, idx) => (
              <li
                key={`${ex.exerciseId}_${idx}`}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="truncate text-zinc-200">{ex.name}</span>
                <div className="flex shrink-0 items-center gap-2 tabular-nums">
                  <span className="text-xs font-medium text-zinc-400">
                    {ex.weight > 0 ? `${formatWeight(ex.weight)} kg` : '-'} ×{' '}
                    {ex.reps > 0 ? `${ex.reps} reps` : '-'}
                  </span>
                  {ex.isPR && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      <Trophy className="h-2.5 w-2.5" />
                      PR
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {session.cardio && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <Activity className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div className="min-w-0 text-xs text-zinc-300">
              <p className="font-semibold text-zinc-100">
                {session.cardio.type} • {session.cardio.durationMinutes} min
                {session.cardio.distanceKm !== undefined &&
                  session.cardio.distanceKm > 0 && (
                    <> • {session.cardio.distanceKm} km</>
                  )}
              </p>
              {session.cardio.notes && (
                <p className="mt-0.5 text-zinc-400">{session.cardio.notes}</p>
              )}
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-4 pt-2 safe-content-pb">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Evolução
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50">
          Histórico & PRs
        </h1>
      </header>

      {/* Segmented Control */}
      <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => setSubTab('calendar')}
          className={`min-h-10 rounded-lg text-sm font-semibold transition-colors touch-manipulation ${
            subTab === 'calendar'
              ? 'bg-emerald-500 text-zinc-950'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Calendário
        </button>
        <button
          type="button"
          onClick={() => setSubTab('retrospective')}
          className={`min-h-10 rounded-lg text-sm font-semibold transition-colors touch-manipulation ${
            subTab === 'retrospective'
              ? 'bg-emerald-500 text-zinc-950'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Retrospectiva
        </button>
      </div>

      {subTab === 'calendar' ? (
        <div className="space-y-4">
          {/* Monthly Calendar */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mês anterior"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 active:bg-zinc-800 touch-manipulation"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="text-sm font-bold text-zinc-100">
                {formatMonthYearPtBr(viewYear, viewMonth)}
              </h2>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Próximo mês"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 active:bg-zinc-800 touch-manipulation"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-zinc-500">
              {WEEKDAYS_SHORT_MON_FIRST.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.dateKey) {
                  return <div key={`empty_${idx}`} className="h-10" />;
                }
                const daySessions = sessionsByDate.get(cell.dateKey) ?? [];
                const hasWorkout = daySessions.length > 0;
                const hasPR = daySessions.some((s) =>
                  s.exercises.some((ex) => ex.completed && ex.isPR)
                );
                const isSelected = selectedDateKey === cell.dateKey;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => {
                      setSelectedDateKey(cell.dateKey!);
                      setShowRetroPicker(false);
                    }}
                    className={`relative flex h-10 flex-col items-center justify-center rounded-xl text-sm font-semibold tabular-nums transition-colors touch-manipulation ${
                      hasWorkout
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-950/60 text-zinc-300 active:bg-zinc-800'
                    } ${
                      isSelected
                        ? 'ring-2 ring-zinc-100 ring-offset-2 ring-offset-zinc-900'
                        : cell.isToday
                          ? 'ring-1 ring-emerald-400'
                          : ''
                    }`}
                  >
                    <span>{cell.dayNumber}</span>
                    {hasPR && (
                      <span
                        aria-label="Dia com PR"
                        className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-300 ring-1 ring-zinc-950"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Day Details */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Dia selecionado ({formatShortDatePtBr(selectedDateKey)})
            </h2>
            {selectedDaySessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 p-5 text-center text-sm text-zinc-400">
                Nenhum treino registrado neste dia.
              </div>
            ) : (
              selectedDaySessions.map(renderSessionCard)
            )}

            {selectedDateKey > todayKey ? (
              <p className="text-center text-xs text-zinc-500">
                Data futura — selecione hoje ou um dia anterior para registrar.
              </p>
            ) : !showRetroPicker ? (
              <button
                type="button"
                onClick={() => setShowRetroPicker(true)}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-300 transition-colors active:bg-emerald-500/20 touch-manipulation"
              >
                <Plus className="h-4 w-4" />
                {selectedDaySessions.length > 0
                  ? 'Adicionar outro treino neste dia'
                  : 'Registrar treino neste dia'}
              </button>
            ) : (
              <div className="space-y-2 rounded-2xl border border-emerald-500/35 bg-zinc-900 p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-zinc-200">
                    Escolha o treino de {formatShortDatePtBr(selectedDateKey)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowRetroPicker(false)}
                    className="text-xs font-medium text-zinc-400 active:text-zinc-200 touch-manipulation"
                  >
                    Fechar
                  </button>
                </div>
                <div className="space-y-2">
                  {routines.map((routine) => (
                    <button
                      key={routine.id}
                      type="button"
                      onClick={() => {
                        setShowRetroPicker(false);
                        onStartRoutine(routine, selectedDateKey);
                      }}
                      className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-left text-sm font-semibold text-zinc-100 active:border-emerald-500/60 touch-manipulation"
                    >
                      <Dumbbell className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span className="truncate">{routine.name}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setShowRetroPicker(false);
                      onStartCardioOnly(selectedDateKey);
                    }}
                    className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-left text-sm font-semibold text-zinc-100 active:border-emerald-500/60 touch-manipulation"
                  >
                    <Activity className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Apenas Cardio</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Month list */}
          {monthSessions.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Treinos do mês ({monthSessions.length})
              </h2>
              {monthSessions.map(renderSessionCard)}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Year selector */}
          <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3">
            <span className="text-sm font-semibold text-zinc-200">
              Retrospectiva do Ano
            </span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Selecionar ano"
              className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm font-bold tabular-nums text-zinc-50 focus:border-emerald-500 focus:outline-none"
            >
              {annualStats.availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <p className="text-xs font-medium text-zinc-400">Check-ins no ano</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">
                {annualStats.uniqueCheckInDays}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {annualStats.totalSessions}{' '}
                {annualStats.totalSessions === 1 ? 'sessão salva' : 'sessões salvas'}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <p className="text-xs font-medium text-zinc-400">PRs batidos</p>
              <p className="mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums text-amber-400">
                <Trophy className="h-5 w-5" />
                {annualStats.totalPRs}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                marcos em {selectedYear}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <p className="text-xs font-medium text-zinc-400">Cardio (tempo)</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-zinc-50">
                {formatMinutesToHours(annualStats.totalCardioMinutes)}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {annualStats.totalCardioMinutes} min totais
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <p className="text-xs font-medium text-zinc-400">Cardio (distância)</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-zinc-50">
                {annualStats.totalCardioKm} km
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                soma registrada
              </p>
            </div>
          </div>

          {/* Exercise PR Evolution */}
          <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-zinc-100">
                Evolução de PRs por exercício
              </h2>
              {trackedExercises.length === 0 ? (
                <p className="text-sm text-zinc-400">
                  Finalize treinos em {selectedYear} com cargas registradas para
                  visualizar a evolução de PRs.
                </p>
              ) : (
                <select
                  value={effectiveExercise}
                  onChange={(e) => setSelectedExercise(e.target.value)}
                  aria-label="Selecionar exercício"
                  className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm font-semibold text-zinc-50 focus:border-emerald-500 focus:outline-none"
                >
                  {trackedExercises.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {evolution && evolution.points.length > 0 && (
              <>
                {/* Comparison callout */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  {evolution.points.length === 1 ? (
                    <p className="text-sm text-zinc-200">
                      <span className="font-semibold">{evolution.exerciseName}:</span>{' '}
                      marca inicial de{' '}
                      <span className="font-bold tabular-nums text-emerald-400">
                        {formatWeight(evolution.startEntry!.weight)} kg
                      </span>{' '}
                      ({evolution.startEntry!.reps} reps) em{' '}
                      {formatShortDatePtBr(evolution.startEntry!.date)}.
                    </p>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-zinc-400">
                          Início vs. atual ({formatShortDatePtBr(evolution.startEntry!.date)}{' '}
                          → {formatShortDatePtBr(evolution.latestEntry!.date)})
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-zinc-100">
                          {formatWeight(evolution.startEntry!.weight)} kg →{' '}
                          {formatWeight(evolution.latestEntry!.weight)} kg
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                          evolution.weightDelta > 0
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : evolution.weightDelta < 0
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {evolution.weightDelta > 0 ? (
                          <TrendingUp className="h-3.5 w-3.5" />
                        ) : evolution.weightDelta < 0 ? (
                          <TrendingDown className="h-3.5 w-3.5" />
                        ) : null}
                        {evolution.weightDelta > 0 ? '+' : ''}
                        {formatWeight(evolution.weightDelta)} kg no ano
                      </span>
                    </div>
                  )}
                </div>

                {/* Chart */}
                <div className="h-56 w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={evolution.points}
                      margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                    >
                      <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        stroke="#71717a"
                        tick={{ fontSize: 11, fill: '#a1a1aa' }}
                      />
                      <YAxis
                        stroke="#71717a"
                        tick={{ fontSize: 11, fill: '#a1a1aa' }}
                        domain={['auto', 'auto']}
                        unit="kg"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#18181b',
                          border: '1px solid #3f3f46',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: '#fafafa',
                        }}
                        formatter={(value: number, _name, item) => [
                          `${formatWeight(value)} kg × ${item.payload.reps} reps${
                            item.payload.isPR ? ' 🏆 PR' : ''
                          }`,
                          'Carga',
                        ]}
                        labelFormatter={(label) => `Data: ${label}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="#22c55e"
                        strokeWidth={2.5}
                        activeDot={{ r: 6, fill: '#22c55e', stroke: '#09090b', strokeWidth: 2 }}
                        dot={(props) => {
                          const { cx, cy, payload, index } = props;
                          if (typeof cx !== 'number' || typeof cy !== 'number') {
                            return <g key={index} />;
                          }
                          const isPR = Boolean(payload?.isPR);
                          return (
                            <circle
                              key={index}
                              cx={cx}
                              cy={cy}
                              r={isPR ? 5 : 3.5}
                              fill={isPR ? '#f59e0b' : '#22c55e'}
                              stroke="#09090b"
                              strokeWidth={1.5}
                            />
                          );
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* PR Milestones List */}
                <div className="space-y-2 border-t border-zinc-800 pt-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Marcos de PR ({evolution.prMilestones.length})
                  </h3>
                  {evolution.prMilestones.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      Nenhum marco marcado como PR neste exercício em {selectedYear}.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {evolution.prMilestones.map((m, idx) => (
                        <li
                          key={`${m.date}_${idx}`}
                          className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-sm"
                        >
                          <span className="inline-flex items-center gap-1.5 text-zinc-200">
                            <Trophy className="h-3.5 w-3.5 text-amber-400" />
                            {formatShortDatePtBr(m.date)}
                          </span>
                          <span className="font-semibold tabular-nums text-amber-300">
                            {formatWeight(m.weight)} kg × {m.reps} reps
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
