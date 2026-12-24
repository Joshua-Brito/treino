import type { WorkoutRoutine } from '../types/workout';

export const CARDIO_TYPES = [
  'Esteira',
  'Bicicleta',
  'Escada',
  'Caminhada',
  'Corrida',
  'Outro',
] as const;

export const LEGACY_PLACEHOLDER_ROUTINE_IDS = new Set([
  'seed_routine_a',
  'seed_routine_b',
]);

export function createSeedRoutines(): WorkoutRoutine[] {
  return [
    {
      id: 'abc_push',
      name: 'Treino A — PUSH',
      exercises: [
        { id: 'push_peito_1', name: 'Supino Inclinado', muscleGroup: 'Peito', targetSets: 3, targetReps: '12' },
        { id: 'push_peito_2', name: 'Fly', muscleGroup: 'Peito', targetSets: 3, targetReps: '12' },
        { id: 'push_peito_3', name: 'Supino Reto', muscleGroup: 'Peito', targetSets: 3, targetReps: '12' },
        { id: 'push_peito_4', name: 'Crossover', muscleGroup: 'Peito', targetSets: 3, targetReps: '12' },
        { id: 'push_ombro_1', name: 'Desenvolvimento de Ombro', muscleGroup: 'Ombro', targetSets: 3, targetReps: '12' },
        { id: 'push_ombro_2', name: 'Elevação Frontal (Polia - Cabo)', muscleGroup: 'Ombro', targetSets: 3, targetReps: '12' },
        { id: 'push_triceps_1', name: 'Tríceps Polia (Barra W)', muscleGroup: 'Tríceps', targetSets: 3, targetReps: '12' },
        { id: 'push_triceps_2', name: 'Tríceps Francês', muscleGroup: 'Tríceps', targetSets: 3, targetReps: '12' },
      ],
    },
    {
      id: 'abc_pull',
      name: 'Treino B — PULL',
      exercises: [
        { id: 'pull_costas_1', name: 'Puxada Alta', muscleGroup: 'Costas', targetSets: 3, targetReps: '12' },
        { id: 'pull_costas_2', name: 'Puxada Alta (Triângulo)', muscleGroup: 'Costas', targetSets: 3, targetReps: '12' },
        { id: 'pull_costas_3', name: 'Remada Curvada (Pegada Palma pra Baixo)', muscleGroup: 'Costas', targetSets: 3, targetReps: '12' },
        { id: 'pull_costas_4', name: 'Remada Serrote (Unilateral)', muscleGroup: 'Costas', targetSets: 3, targetReps: '12' },
        { id: 'pull_ombro_1', name: 'Elevação Lateral', muscleGroup: 'Ombro', targetSets: 3, targetReps: '12' },
        { id: 'pull_ombro_2', name: 'Fly Inverso', muscleGroup: 'Ombro', targetSets: 3, targetReps: '12' },
        { id: 'pull_ombro_3', name: 'Encolhimento Trapézio', muscleGroup: 'Ombro', targetSets: 3, targetReps: '12' },
        { id: 'pull_biceps_1', name: 'Bíceps Scott', muscleGroup: 'Bíceps', targetSets: 3, targetReps: '12' },
        { id: 'pull_biceps_2', name: 'Bíceps na Polia de Costas (Suporte do Crossover)', muscleGroup: 'Bíceps', targetSets: 3, targetReps: '12' },
      ],
    },
    {
      id: 'abc_legs',
      name: 'Treino C — LEGS',
      exercises: [
        { id: 'legs_quad_1', name: 'Extensora', muscleGroup: 'Quadríceps', targetSets: 3, targetReps: '12' },
        { id: 'legs_quad_2', name: 'Agachamento', muscleGroup: 'Quadríceps', targetSets: 3, targetReps: '12' },
        { id: 'legs_quad_3', name: 'Leg Press', muscleGroup: 'Quadríceps', targetSets: 3, targetReps: '12' },
        { id: 'legs_post_1', name: 'Flexora Deitada', muscleGroup: 'Posterior', targetSets: 3, targetReps: '12' },
        { id: 'legs_post_2', name: 'Flexora Sentada', muscleGroup: 'Posterior', targetSets: 3, targetReps: '12' },
        { id: 'legs_gluteo_1', name: 'Elevação Pélvica', muscleGroup: 'Glúteo', targetSets: 3, targetReps: '12' },
        { id: 'legs_pant_1', name: 'Panturrilha Sentada (ou no Leg Press)', muscleGroup: 'Panturrilha', targetSets: 3, targetReps: 'falha' },
        { id: 'legs_pant_2', name: 'Panturrilha em Pé', muscleGroup: 'Panturrilha', targetSets: 3, targetReps: 'falha' },
      ],
    },
  ];
}

export const createOfficialRoutines = createSeedRoutines;

export function isUsingSeedRoutines(routines: WorkoutRoutine[]): boolean {
  return routines.some((r) => LEGACY_PLACEHOLDER_ROUTINE_IDS.has(r.id));
}

export function getRoutineMuscleGroups(routine: WorkoutRoutine): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const ex of routine.exercises) {
    const group = ex.muscleGroup?.trim();
    if (group && !seen.has(group.toLowerCase())) {
      seen.add(group.toLowerCase());
      result.push(group);
    }
  }
  return result;
}
