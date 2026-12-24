import { describe, expect, it } from 'vitest';
import {
  clampToTodayOrPast,
  getLocalDateKey,
  parseLocalDateKey,
} from '../date';
import {
  detectAutoPR,
  getAnnualStats,
  getExerciseEvolution,
  getExerciseRecord,
  getRoutineCycleStatus,
  normalizeExerciseName,
} from '../stats';
import { createSeedRoutines } from '../seed';
import { parseAndValidateBackup } from '../storage';
import type { WorkoutSession } from '../../types/workout';

const sampleSessions: WorkoutSession[] = [
  {
    id: 's1',
    date: '2026-01-10',
    routineId: 'r1',
    routineName: 'Treino B - Inferiores',
    exercises: [
      {
        exerciseId: 'ex_squat',
        name: 'Agachamento Livre',
        completed: true,
        weight: 60,
        reps: 10,
        isPR: false,
      },
      {
        exerciseId: 'ex_leg',
        name: 'Leg Press 45°',
        completed: false,
        weight: 120,
        reps: 12,
        isPR: false,
      },
    ],
    cardio: {
      type: 'Esteira',
      durationMinutes: 25,
      distanceKm: 2.5,
    },
    completedAt: '2026-01-10T10:00:00.000Z',
  },
  {
    id: 's2',
    date: '2026-03-15',
    routineId: 'r1',
    routineName: 'Treino B - Inferiores',
    exercises: [
      {
        exerciseId: 'ex_squat_renamed',
        name: 'agachamento  livre',
        completed: true,
        weight: 60,
        reps: 12,
        isPR: true,
      },
    ],
    cardio: {
      type: 'Bicicleta',
      durationMinutes: 40,
      distanceKm: 11.2,
    },
    completedAt: '2026-03-15T11:00:00.000Z',
  },
  {
    id: 's3',
    date: '2026-06-20',
    routineId: 'r1',
    routineName: 'Treino B - Inferiores',
    exercises: [
      {
        exerciseId: 'ex_squat',
        name: 'Agachamento Livre',
        completed: true,
        weight: 80,
        reps: 8,
        isPR: true,
      },
    ],
    completedAt: '2026-06-20T09:30:00.000Z',
  },
  {
    id: 's4',
    date: '2026-06-20',
    routineName: 'Cardio — Corrida',
    exercises: [],
    cardio: {
      type: 'Corrida',
      durationMinutes: 30,
      distanceKm: 5.0,
    },
    completedAt: '2026-06-20T18:00:00.000Z',
  },
  {
    id: 's_prev_year',
    date: '2025-12-28',
    routineName: 'Treino A',
    exercises: [
      {
        exerciseId: 'ex_bench',
        name: 'Supino Reto',
        completed: true,
        weight: 50,
        reps: 10,
        isPR: true,
      },
    ],
    completedAt: '2025-12-28T10:00:00.000Z',
  },
];

describe('date helpers', () => {
  it('formats local date without UTC shift late at night', () => {
    const lateNight = new Date(2026, 11, 24, 23, 55, 0);
    expect(getLocalDateKey(lateNight)).toBe('2026-12-24');
  });

  it('round-trips YYYY-MM-DD through parseLocalDateKey', () => {
    const parsed = parseLocalDateKey('2026-02-09');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(1);
    expect(parsed.getDate()).toBe(9);
  });
});

describe('PR detection and exercise matching', () => {
  it('normalizes accents, casing, and extra whitespace', () => {
    expect(normalizeExerciseName('  Tríceps   CORDA ')).toBe('triceps corda');
  });

  it('returns empty record for first-time exercise and does not auto-flag PR', () => {
    const record = getExerciseRecord(sampleSessions, {
      exerciseId: 'new_ex',
      name: 'Remada Baixa',
    });
    expect(record.hasHistory).toBe(false);
    expect(detectAutoPR(record, 40, 12)).toBe(false);
  });

  it('ignores incomplete exercises and matches by normalized name', () => {
    const incomplete = getExerciseRecord(sampleSessions, {
      exerciseId: 'ex_leg',
      name: 'Leg Press 45°',
    });
    expect(incomplete.hasHistory).toBe(false);

    const squat = getExerciseRecord(sampleSessions, {
      exerciseId: 'other_id',
      name: 'AGACHAMENTO LIVRE',
    });
    expect(squat.hasHistory).toBe(true);
    expect(squat.maxWeight).toBe(80);
    expect(squat.bestRepsAtMaxWeight).toBe(8);
    expect(squat.lastWeight).toBe(80);
  });

  it('detects PR on higher weight or same weight with higher reps only', () => {
    const record = {
      hasHistory: true,
      maxWeight: 80,
      bestRepsAtMaxWeight: 8,
      lastWeight: 80,
      lastReps: 8,
    };
    expect(detectAutoPR(record, 82.5, 6)).toBe(true);
    expect(detectAutoPR(record, 80, 9)).toBe(true);
    expect(detectAutoPR(record, 80, 8)).toBe(false);
    expect(detectAutoPR(record, 75, 15)).toBe(false);
    expect(detectAutoPR(record, 0, 0)).toBe(false);
  });
});

describe('annual stats and exercise evolution', () => {
  it('aggregates yearly check-ins, cardio totals, and PR count accurately', () => {
    const stats = getAnnualStats(sampleSessions, 2026, 2026);
    expect(stats.totalSessions).toBe(4);
    expect(stats.uniqueCheckInDays).toBe(3); // 2 sessions on 2026-06-20
    expect(stats.totalCardioMinutes).toBe(95);
    expect(stats.totalCardioKm).toBe(18.7);
    expect(stats.totalPRs).toBe(2);
    expect(stats.availableYears).toEqual([2026, 2025]);
  });

  it('computes start vs current delta and PR milestones', () => {
    const evo = getExerciseEvolution(sampleSessions, 'Agachamento Livre', 2026);
    expect(evo.points).toHaveLength(3);
    expect(evo.startEntry?.weight).toBe(60);
    expect(evo.latestEntry?.weight).toBe(80);
    expect(evo.weightDelta).toBe(20);
    expect(evo.maxWeight).toBe(80);
    expect(evo.prMilestones).toHaveLength(2);
  });
});

describe('backup validation', () => {
  it('accepts a valid backup JSON payload', () => {
    const valid = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-24T00:00:00.000Z',
      routines: [
        {
          id: 'r1',
          name: 'Treino A',
          exercises: [
            { id: 'e1', name: 'Supino Reto', targetSets: 4, targetReps: '8-12' },
          ],
        },
      ],
      sessions: sampleSessions.slice(0, 1),
    });

    const result = parseAndValidateBackup(valid);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.routines).toHaveLength(1);
      expect(result.data.sessions).toHaveLength(1);
    }
  });

  it('rejects malformed JSON and invalid schemas', () => {
    expect(parseAndValidateBackup('{not json').ok).toBe(false);
    expect(parseAndValidateBackup('{"routines":[]}').ok).toBe(false);
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          routines: [{ id: 'r1', name: 'A', exercises: 'wrong' }],
          sessions: [],
        })
      ).ok
    ).toBe(false);
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          routines: [],
          sessions: [{ id: 's1', date: '24/12/2026', routineName: 'A', exercises: [], completedAt: '' }],
        })
      ).ok
    ).toBe(false);
  });
});

describe('official ABC routines and flexible cycle tracker', () => {
  it('seeds Push (8), Pull (9), and Legs (8) with calves set to 3x falha', () => {
    const abc = createSeedRoutines();
    expect(abc).toHaveLength(3);
    expect(abc[0].name).toBe('Treino A — PUSH');
    expect(abc[0].exercises).toHaveLength(8);
    expect(abc[1].name).toBe('Treino B — PULL');
    expect(abc[1].exercises).toHaveLength(9);
    expect(abc[2].name).toBe('Treino C — LEGS');
    expect(abc[2].exercises).toHaveLength(8);

    const calves = abc[2].exercises.filter((e) => e.muscleGroup === 'Panturrilha');
    expect(calves).toHaveLength(2);
    expect(calves.every((e) => e.targetSets === 3 && e.targetReps === 'falha')).toBe(true);
  });

  it('tracks flexible ABC cycles in order, out of order, and ignores cardio-only days', () => {
    const abc = createSeedRoutines();
    expect(getRoutineCycleStatus(abc, [])).toEqual({
      completedRoutineIds: [],
      nextRoutineId: 'abc_push',
      completedCycles: 0,
      lastRoutineName: null,
    });

    const sA: WorkoutSession = {
      id: 'sa',
      date: '2026-12-21',
      routineId: 'abc_push',
      routineName: 'Treino A — PUSH',
      exercises: [],
      completedAt: '2026-12-21T10:00:00.000Z',
    };
    expect(getRoutineCycleStatus(abc, [sA]).nextRoutineId).toBe('abc_pull');
    expect(getRoutineCycleStatus(abc, [sA]).completedRoutineIds).toEqual(['abc_push']);

    const sCardio: WorkoutSession = {
      id: 'scardio',
      date: '2026-12-22',
      routineName: 'Cardio — Esteira',
      exercises: [],
      cardio: { type: 'Esteira', durationMinutes: 30 },
      completedAt: '2026-12-22T10:00:00.000Z',
    };
    expect(getRoutineCycleStatus(abc, [sA, sCardio]).nextRoutineId).toBe('abc_pull');

    // Out-of-order: did A and C -> suggests B until full cycle completes
    const sC: WorkoutSession = {
      id: 'sc',
      date: '2026-12-23',
      routineId: 'abc_legs',
      routineName: 'Treino C — LEGS',
      exercises: [],
      completedAt: '2026-12-23T10:00:00.000Z',
    };
    const statusAC = getRoutineCycleStatus(abc, [sA, sCardio, sC]);
    expect(statusAC.completedCycles).toBe(0);
    expect(statusAC.completedRoutineIds).toEqual(['abc_push', 'abc_legs']);
    expect(statusAC.nextRoutineId).toBe('abc_pull');

    // Completing B finishes the cycle and resets back to A
    const sB: WorkoutSession = {
      id: 'sb',
      date: '2026-12-24',
      routineId: 'abc_pull',
      routineName: 'Treino B — PULL',
      exercises: [],
      completedAt: '2026-12-24T10:00:00.000Z',
    };
    const statusABC = getRoutineCycleStatus(abc, [sA, sCardio, sC, sB]);
    expect(statusABC.completedCycles).toBe(1);
    expect(statusABC.completedRoutineIds).toEqual([]);
    expect(statusABC.nextRoutineId).toBe('abc_legs');
  });
});

describe('retroactive workout logging', () => {
  it('clamps future and invalid date keys to todayKey while preserving valid past/today dates', () => {
    expect(clampToTodayOrPast('2026-12-20', '2026-12-24')).toBe('2026-12-20');
    expect(clampToTodayOrPast('2026-12-24', '2026-12-24')).toBe('2026-12-24');
    expect(clampToTodayOrPast('2026-12-28', '2026-12-24')).toBe('2026-12-24');
    expect(clampToTodayOrPast('invalid-date', '2026-12-24')).toBe('2026-12-24');
  });

  it('ignores sessions after upToDateKey when computing historical exercise records and PRs', () => {
    const recMarch = getExerciseRecord(
      sampleSessions,
      { name: 'Agachamento Livre' },
      '2026-03-15'
    );
    expect(recMarch.hasHistory).toBe(true);
    expect(recMarch.maxWeight).toBe(60);
    expect(recMarch.bestRepsAtMaxWeight).toBe(12);

    // Logging 70kg on 2026-04-01 should be a PR relative to history up to April even though June has 80kg
    expect(detectAutoPR(recMarch, 70, 10)).toBe(true);

    const recJanStart = getExerciseRecord(
      sampleSessions,
      { name: 'Agachamento Livre' },
      '2026-01-05'
    );
    expect(recJanStart.hasHistory).toBe(false);
  });

  it('integrates retroactively logged sessions chronologically in evolution and ABC cycle', () => {
    const abc = createSeedRoutines();
    const withRetro: WorkoutSession[] = [
      {
        id: 's_today_c',
        date: '2026-12-24',
        routineId: 'abc_legs',
        routineName: 'Treino C — LEGS',
        exercises: [
          {
            exerciseId: 'legs_quad_2',
            name: 'Agachamento',
            completed: true,
            weight: 90,
            reps: 10,
            isPR: false,
          },
        ],
        completedAt: '2026-12-24T10:00:00.000Z',
      },
      // Added retroactively AFTER s_today_c, but dated earlier
      {
        id: 's_retro_a',
        date: '2026-12-21',
        routineId: 'abc_push',
        routineName: 'Treino A — PUSH',
        exercises: [],
        completedAt: '2026-12-24T12:00:00.000Z',
      },
      {
        id: 's_retro_legs_early',
        date: '2026-12-20',
        routineId: 'abc_legs',
        routineName: 'Treino C — LEGS',
        exercises: [
          {
            exerciseId: 'legs_quad_2',
            name: 'Agachamento',
            completed: true,
            weight: 70,
            reps: 10,
            isPR: false,
          },
        ],
        completedAt: '2026-12-24T12:05:00.000Z',
      },
    ];

    const evo = getExerciseEvolution(withRetro, 'Agachamento', 2026);
    expect(evo.points.map((p) => p.weight)).toEqual([70, 90]);
    expect(evo.weightDelta).toBe(20);

    const cycle = getRoutineCycleStatus(abc, withRetro);
    expect(cycle.completedRoutineIds).toEqual(['abc_legs', 'abc_push']);
    expect(cycle.nextRoutineId).toBe('abc_pull');
  });
});
