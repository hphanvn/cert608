import { describe, expect, it } from 'vitest';
import {
  checkNonCondensables,
  lookupPressureAtTemp,
  lookupTempAtPressure,
} from '@/data/ptChartData';
import { EVACUATION_TABLE_1 } from '@/data/regulatoryConstants';
import {
  buildTable1Scenarios,
  pickNextTable1Scenario,
} from '@/lib/drills/table1Drill';
import { createEmptyState } from '@/lib/storage';
import { computeStudyPlan } from '@/lib/studyPlanner';
import { mergeStudyStates } from '@/lib/syncMerge';

describe('interactive drills, study planner & sync merge', () => {
  it('builds Table 1 & small-appliance scenarios matching regulatoryConstants', () => {
    const scenarios = buildTable1Scenarios();
    expect(scenarios.length).toBe(EVACUATION_TABLE_1.length * 2 + 2);

    const medLargeAfter = scenarios.find(
      (s) => s.id === 't1-after-Medium-pressure (≥ 200 lb)',
    );
    expect(medLargeAfter?.correctAnswer).toBe('15 in Hg');

    const picked = pickNextTable1Scenario(scenarios, scenarios[0]!.id, () => 0);
    expect(picked.id).not.toBe(scenarios[0]!.id);
  });

  it('interpolates P-T chart, blend glide, R-123 vacuum, and non-condensables accurately', () => {
    const r407c = lookupPressureAtTemp('R-407C', 75);
    expect(r407c.bubblePsig).toBeGreaterThan(r407c.dewPsig);

    const r454b = lookupPressureAtTemp('R-454B', 75);
    expect(r454b.bubblePsig).toBeCloseTo(201.8, 1);
    expect(r454b.dewPsig).toBeCloseTo(195.2, 1);

    const r123 = lookupPressureAtTemp('R-123', 60);
    expect(r123.bubblePsig).toBeLessThan(0);

    const tempBack = lookupTempAtPressure('R-22', 132.2, 'dew');
    expect(tempBack).toBeCloseTo(75, 0);

    const nc = checkNonCondensables({
      refrigerantId: 'R-410A',
      ambientTempF: 75,
      measuredStaticPsig: 255,
    });
    expect(nc.likelyNonCondensables).toBe(true);
    expect(nc.deltaPsig).toBeCloseTo(37.5, 1);
  });

  it('computes targeted daily crunch plan for section retakers', () => {
    const plan = computeStudyPlan({
      goal: {
        preset: 'custom',
        targetSections: ['type2', 'type3'],
        examDateIso: '2026-12-18',
        updatedAt: 1000,
      },
      attempts: [
        {
          questionId: 'type2-001',
          section: 'type2',
          correct: false,
          sessionId: 's1',
          mode: 'study',
          ts: 100,
        },
      ],
      mistakes: {
        'type2-001': {
          questionId: 'type2-001',
          wrongCount: 1,
          consecutiveCorrectSessions: 0,
          lastWrongSessionId: 's1',
          lastCorrectSessionId: null,
          updatedAt: 100,
        },
      },
      bankCounts: { core: 10, type1: 10, type2: 10, type3: 10 },
      nowMs: new Date(2026, 11, 13, 9, 0, 0).getTime(),
    });

    expect(plan.daysUntilExam).toBe(5);
    expect(plan.mistakesInTarget).toBe(1);
    expect(plan.remainingCoverageQuestions).toBe(19);
    expect(plan.dailyQuestionTarget).toBeGreaterThanOrEqual(10);
  });

  it('merges offline client & server states deterministically without losing data', () => {
    const server = createEmptyState();
    server.attempts = [
      {
        questionId: 'core-001',
        section: 'core',
        correct: true,
        sessionId: 's1',
        mode: 'study',
        ts: 100,
      },
    ];
    server.bookmarks = ['core-001'];
    server.drillStats.table1BestScore = 12;

    const client = createEmptyState();
    client.attempts = [
      {
        questionId: 'core-001',
        section: 'core',
        correct: true,
        sessionId: 's1',
        mode: 'study',
        ts: 100,
      },
      {
        questionId: 'type1-001',
        section: 'type1',
        correct: false,
        sessionId: 's2',
        mode: 'study',
        ts: 200,
      },
    ];
    client.bookmarks = ['type1-001'];
    client.drillStats.table1BestScore = 18;
    client.drillStats.mythsCompleted = ['myth-01'];

    const merged = mergeStudyStates(server, client);
    expect(merged.attempts).toHaveLength(2);
    expect(merged.bookmarks.sort()).toEqual(['core-001', 'type1-001']);
    expect(merged.drillStats.table1BestScore).toBe(18);
    expect(merged.drillStats.mythsCompleted).toEqual(['myth-01']);
    expect('isPro' in merged).toBe(false);
  });
});
