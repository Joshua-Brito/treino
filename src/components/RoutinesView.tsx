import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronRight,
  Dumbbell,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { ExerciseTemplate, WorkoutRoutine } from '../types/workout';
import { createId } from '../lib/id';
import { getRoutineMuscleGroups } from '../lib/seed';

interface RoutinesViewProps {
  routines: WorkoutRoutine[];
  onSaveRoutines: (routines: WorkoutRoutine[]) => void;
}

export function RoutinesView({ routines, onSaveRoutines }: RoutinesViewProps) {
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add exercise form inside editor
  const [exName, setExName] = useState('');
  const [exGroup, setExGroup] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('12');

  const editingRoutine = routines.find((r) => r.id === editingRoutineId) ?? null;

  const handleCreateRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRoutineName.trim();
    if (!trimmed) return;
    const created: WorkoutRoutine = {
      id: createId('routine'),
      name: trimmed,
      exercises: [],
    };
    onSaveRoutines([...routines, created]);
    setNewRoutineName('');
    setShowNewForm(false);
    setEditingRoutineId(created.id);
  };

  const updateRoutine = (
    routineId: string,
    updater: (r: WorkoutRoutine) => WorkoutRoutine
  ) => {
    onSaveRoutines(routines.map((r) => (r.id === routineId ? updater(r) : r)));
  };

  const handleDeleteRoutine = (routineId: string) => {
    onSaveRoutines(routines.filter((r) => r.id !== routineId));
    setConfirmDeleteId(null);
    if (editingRoutineId === routineId) setEditingRoutineId(null);
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoutine) return;
    const trimmedName = exName.trim();
    if (!trimmedName) return;
    const setsNum = Math.max(1, Math.min(20, Math.round(Number(exSets) || 3)));
    const repsStr = exReps.trim() || '8-12';

    const newExercise: ExerciseTemplate = {
      id: createId('ex'),
      name: trimmedName,
      ...(exGroup.trim() ? { muscleGroup: exGroup.trim() } : {}),
      targetSets: setsNum,
      targetReps: repsStr,
    };

    updateRoutine(editingRoutine.id, (r) => ({
      ...r,
      exercises: [...r.exercises, newExercise],
    }));
    setExName('');
  };

  const handleMoveExercise = (index: number, direction: -1 | 1) => {
    if (!editingRoutine) return;
    const target = index + direction;
    if (target < 0 || target >= editingRoutine.exercises.length) return;
    updateRoutine(editingRoutine.id, (r) => {
      const next = [...r.exercises];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...r, exercises: next };
    });
  };

  const handleRemoveExercise = (exId: string) => {
    if (!editingRoutine) return;
    updateRoutine(editingRoutine.id, (r) => ({
      ...r,
      exercises: r.exercises.filter((ex) => ex.id !== exId),
    }));
  };

  const handleUpdateExercise = (
    exId: string,
    patch: Partial<ExerciseTemplate>
  ) => {
    if (!editingRoutine) return;
    updateRoutine(editingRoutine.id, (r) => ({
      ...r,
      exercises: r.exercises.map((ex) =>
        ex.id === exId ? { ...ex, ...patch } : ex
      ),
    }));
  };

  if (editingRoutine) {
    return (
      <div className="space-y-4 pt-2 safe-content-pb">
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingRoutineId(null);
              setConfirmDeleteId(null);
            }}
            className="flex min-h-11 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm font-medium text-zinc-200 active:bg-zinc-800 touch-manipulation"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>

          {confirmDeleteId === editingRoutine.id ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 touch-manipulation"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleDeleteRoutine(editingRoutine.id)}
                className="min-h-10 rounded-xl bg-red-500/20 px-3 text-xs font-semibold text-red-300 ring-1 ring-red-500/40 touch-manipulation"
              >
                Confirmar exclusão
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(editingRoutine.id)}
              className="flex min-h-11 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-400 active:text-red-400 touch-manipulation"
            >
              <Trash2 className="h-4 w-4" />
              Excluir ficha
            </button>
          )}
        </header>

        <label className="block">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Nome da ficha
          </span>
          <input
            type="text"
            value={editingRoutine.name}
            onChange={(e) =>
              updateRoutine(editingRoutine.id, (r) => ({
                ...r,
                name: e.target.value,
              }))
            }
            placeholder="Ex: Treino A - Peito/Tríceps"
            className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-base font-semibold text-zinc-50 focus:border-emerald-500 focus:outline-none"
          />
        </label>

        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Exercícios ({editingRoutine.exercises.length})
          </h2>

          {editingRoutine.exercises.length === 0 && (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 p-5 text-center text-sm text-zinc-400">
              Nenhum exercício nesta ficha ainda. Adicione o primeiro abaixo.
            </div>
          )}

          {editingRoutine.exercises.map((ex, index) => (
            <div
              key={ex.id}
              className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={ex.name}
                  onChange={(e) =>
                    handleUpdateExercise(ex.id, { name: e.target.value })
                  }
                  aria-label="Nome do exercício"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-sm font-semibold text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleMoveExercise(index, -1)}
                  disabled={index === 0}
                  aria-label="Mover para cima"
                  className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 disabled:opacity-30 touch-manipulation"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveExercise(index, 1)}
                  disabled={index === editingRoutine.exercises.length - 1}
                  aria-label="Mover para baixo"
                  className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 disabled:opacity-30 touch-manipulation"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={ex.muscleGroup ?? ''}
                  onChange={(e) =>
                    handleUpdateExercise(ex.id, {
                      muscleGroup: e.target.value || undefined,
                    })
                  }
                  placeholder="Grupo muscular (ex: Peito)"
                  aria-label="Grupo muscular"
                  className="h-9 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-300 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-end gap-2">
                <label className="w-24">
                  <span className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Séries
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="20"
                    value={ex.targetSets}
                    onChange={(e) =>
                      handleUpdateExercise(ex.id, {
                        targetSets: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-sm font-semibold tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </label>

                <label className="min-w-0 flex-1">
                  <span className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Reps alvo
                  </span>
                  <input
                    type="text"
                    value={ex.targetReps}
                    onChange={(e) =>
                      handleUpdateExercise(ex.id, {
                        targetReps: e.target.value,
                      })
                    }
                    placeholder="8-12"
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-sm font-semibold text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleRemoveExercise(ex.id)}
                  aria-label={`Remover ${ex.name}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 active:text-red-400 touch-manipulation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Add Exercise Form */}
        <form
          onSubmit={handleAddExercise}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
        >
          <h3 className="text-sm font-bold text-zinc-100">Adicionar exercício</h3>
          <input
            type="text"
            value={exName}
            onChange={(e) => setExName(e.target.value)}
            placeholder="Nome (ex: Supino Inclinado)"
            className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-50 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            value={exGroup}
            onChange={(e) => setExGroup(e.target.value)}
            placeholder="Grupo muscular (opcional, ex: Peito, Costas)"
            className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-50 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-zinc-400">
                Séries alvo
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="20"
                value={exSets}
                onChange={(e) => setExSets(e.target.value)}
                className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm font-semibold tabular-nums text-zinc-50 focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-zinc-400">
                Reps alvo
              </span>
              <input
                type="text"
                value={exReps}
                onChange={(e) => setExReps(e.target.value)}
                placeholder="8-12"
                className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm font-semibold text-zinc-50 focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>
          <button
            type="submit"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 active:bg-emerald-400 touch-manipulation"
          >
            <Plus className="h-4 w-4" />
            Adicionar à ficha
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4 pt-2 safe-content-pb">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Planejamento
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50">
            Fichas de Treino
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((prev) => !prev)}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-sm font-bold text-zinc-950 active:bg-emerald-400 touch-manipulation"
        >
          <Plus className="h-4 w-4" />
          Nova Ficha
        </button>
      </header>

      {showNewForm && (
        <form
          onSubmit={handleCreateRoutine}
          className="space-y-3 rounded-2xl border border-emerald-500/40 bg-zinc-900 p-4"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-zinc-300">
              Nome da nova ficha
            </span>
            <input
              type="text"
              autoFocus
              value={newRoutineName}
              onChange={(e) => setNewRoutineName(e.target.value)}
              placeholder="Ex: Treino C - Ombro/Braço"
              className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-50 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setShowNewForm(false);
                setNewRoutineName('');
              }}
              className="min-h-11 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 text-sm font-medium text-zinc-300 touch-manipulation"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 flex-1 rounded-xl bg-emerald-500 text-sm font-bold text-zinc-950 active:bg-emerald-400 touch-manipulation"
            >
              Criar ficha
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {routines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 p-8 text-center">
            <Dumbbell className="mx-auto h-8 w-8 text-zinc-600" />
            <p className="mt-2 text-sm font-medium text-zinc-300">
              Nenhuma ficha cadastrada
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Toque em &ldquo;Nova Ficha&rdquo; para montar seu treino.
            </p>
          </div>
        ) : (
          routines.map((routine) => {
            const groups = getRoutineMuscleGroups(routine);
            return (
              <button
                key={routine.id}
                type="button"
                onClick={() => setEditingRoutineId(routine.id)}
                className="flex min-h-18 w-full items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-left transition-colors active:bg-zinc-800 touch-manipulation"
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-zinc-50">
                    {routine.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {routine.exercises.length}{' '}
                    {routine.exercises.length === 1 ? 'exercício' : 'exercícios'}
                    {groups.length > 0 && (
                      <> • {groups.join(', ')}</>
                    )}
                    {groups.length === 0 && routine.exercises.length > 0 && (
                      <>
                        {' '}
                        •{' '}
                        {routine.exercises
                          .slice(0, 3)
                          .map((e) => e.name)
                          .join(', ')}
                        {routine.exercises.length > 3 ? '...' : ''}
                      </>
                    )}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500" />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
