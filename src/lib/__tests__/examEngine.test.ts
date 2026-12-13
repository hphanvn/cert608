import { describe, expect, it } from 'vitest';
import {
  buildExamDraft,
  computeRemainingSeconds,
  computeSectionReadiness,
  computeTargetedReadiness,
  computeUniversalReadiness,
  deterministicOptionOrder,
  getOrderedOptions,
  gradeExam,
  passMark,
  recordSessionAttempt,
  summarizeReadiness,
  updateMistakesForAnswer,
} from '@/lib/examEngine';
import { createEmptyState } from '@/lib/storage';
import type {
  ActiveExamDraft,
  ExamSection,
  MistakesState,
  OptionId,
  Question,
} from '@/types/exam';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function makeQuestion(
  section: ExamSection,
  num: number,
  correctOptionId: OptionId = 'B',
  isFreePreview = true,
): Question {
  const padded = String(num).padStart(3, '0');
  return {
    id: `${section}-${padded}`,
    section,
    topic: `Topic ${num}`,
    difficulty: 'exam',
    examScope: 'exam',
    isA2LOrNewRule: false,
    isFreePreview,
    stem: `Sample question ${section}-${padded} testing regulatory rules?`,
    options: [
      { id: 'A', text: `Choice text alpha ${padded}`, rationale: 'Rationale specifically for alpha option length check.' },
      { id: 'B', text: `Choice text beta ${padded}`, rationale: 'Rationale specifically for beta option length check.' },
      { id: 'C', text: `Choice text gamma ${padded}`, rationale: 'Rationale specifically for gamma option length check.' },
      { id: 'D', text: `Choice text delta ${padded}`, rationale: 'Rationale specifically for delta option length check.' },
    ],
    correctOptionId,
    explanation: 'Clear explanation grounded in Section 608 federal rules.',
    sourceCitation: '40 CFR § 82.156',
    sourceUrl: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156',
    lastVerifiedDate: '2026-12',
  };
}

describe('examEngine', () => {
  it('computes passMark with exact integer 70% math', () => {
    expect(passMark(25)).toBe(18);
    expect(passMark(5)).toBe(4);
    expect(passMark(10)).toBe(7);
    expect(passMark(0)).toBe(0);
  });

  it('preserves option.id <-> rationale integrity after Fisher-Yates shuffle and grades accurately', () => {
    const questions = [makeQuestion('core', 1, 'C')];
    const draft = buildExamDraft({
      mode: 'section',
      section: 'core',
      allQuestions: questions,
      durationSec: null,
      sessionId: 'sess-1',
      rng: createSeededRng(42),
    });

    const q = questions[0];
    const ordered = getOrderedOptions(q, draft.optionOrder[q.id]);
    expect(ordered).toHaveLength(4);

    // Every rendered option keeps its exact id-matched rationale
    for (const opt of ordered) {
      const original = q.options.find((o) => o.id === opt.id);
      expect(opt.rationale).toBe(original?.rationale);
    }

    // Selecting option id 'C' regardless of slot index grades as correct
    const answeredDraft: ActiveExamDraft = {
      ...draft,
      answers: { [q.id]: 'C' },
    };
    const result = gradeExam(answeredDraft, { [q.id]: q });
    expect(result.sectionGrades[0]?.correct).toBe(1);
    expect(result.passed).toBe(true);

    // Selecting an incorrect option id fails
    const wrongDraft: ActiveExamDraft = {
      ...draft,
      answers: { [q.id]: 'A' },
    };
    const wrongResult = gradeExam(wrongDraft, { [q.id]: q });
    expect(wrongResult.sectionGrades[0]?.correct).toBe(0);
    expect(wrongResult.passed).toBe(false);
  });

  it('enforces strict Universal grading and Core-gated earned certifications', () => {
    const bank: Question[] = [];
    const byId: Record<string, Question> = {};
    for (const sec of ['core', 'type1', 'type2', 'type3'] as const) {
      for (let i = 1; i <= 25; i += 1) {
        const q = makeQuestion(sec, i, 'A');
        bank.push(q);
        byId[q.id] = q;
      }
    }

    const draft = buildExamDraft({
      mode: 'universal',
      allQuestions: bank,
      durationSec: 7200,
      sessionId: 'uni-1',
      rng: createSeededRng(7),
    });

    // Core 25/25, Type I 25/25, Type II 25/25, Type III 17/25 -> Universal fails, earns Core, Type I, Type II
    const answers: Record<string, OptionId> = {};
    let type3Correct = 0;
    for (const qId of draft.questionIds) {
      if (qId.startsWith('type3-')) {
        if (type3Correct < 17) {
          answers[qId] = 'A';
          type3Correct += 1;
        } else {
          answers[qId] = 'B';
        }
      } else {
        answers[qId] = 'A';
      }
    }

    const res = gradeExam({ ...draft, answers }, byId);
    expect(res.passed).toBe(false);
    expect(res.earnedCertifications).toEqual(['Core', 'Type I', 'Type II']);

    // If Core fails (17/25) even when Types are 25/25, ZERO certifications are earned
    const noCoreAnswers = { ...answers };
    let coreCorrect = 0;
    for (const qId of draft.questionIds) {
      if (qId.startsWith('type3-')) {
        noCoreAnswers[qId] = 'A';
      } else if (qId.startsWith('core-')) {
        if (coreCorrect < 17) {
          noCoreAnswers[qId] = 'A';
          coreCorrect += 1;
        } else {
          noCoreAnswers[qId] = 'B';
        }
      }
    }
    const noCoreRes = gradeExam({ ...draft, answers: noCoreAnswers }, byId);
    expect(noCoreRes.passed).toBe(false);
    expect(noCoreRes.earnedCertifications).toEqual([]);
  });

  it('handles small dynamic pools cleanly without duplicate IDs and scales pass mark', () => {
    const bank = Array.from({ length: 10 }, (_, idx) =>
      makeQuestion('type1', idx + 1, 'B'),
    );
    const byId = Object.fromEntries(bank.map((q) => [q.id, q]));

    const draft = buildExamDraft({
      mode: 'section',
      section: 'type1',
      allQuestions: bank,
      durationSec: null,
      sessionId: 'pool-1',
      rng: createSeededRng(99),
    });

    expect(draft.questionIds).toHaveLength(10);
    expect(new Set(draft.questionIds).size).toBe(10);

    const answers = Object.fromEntries(draft.questionIds.slice(0, 7).map((id) => [id, 'B' as OptionId]));
    const result = gradeExam({ ...draft, answers }, byId);
    expect(result.sectionGrades[0]?.passMark).toBe(7);
    expect(result.sectionGrades[0]?.targetPoolSize).toBe(25);
    expect(result.passed).toBe(true);
  });

  it('computes coverage-scaled Readiness Score cleanly', () => {
    expect(computeSectionReadiness([], 'core', 25)).toBe(0);
    expect(computeSectionReadiness([], 'core', 0)).toBe(0);

    // 1/1 correct against full bank of 10 -> 10% (not 100%)
    const oneRight = [
      {
        questionId: 'core-001',
        section: 'core' as const,
        correct: true,
        sessionId: 's1',
        mode: 'study' as const,
        ts: 1,
      },
    ];
    expect(computeSectionReadiness(oneRight, 'core', 10)).toBe(10);
    // 1/1 correct against full bank of 25 -> 4%
    expect(computeSectionReadiness(oneRight, 'core', 25)).toBe(4);

    const univ = computeUniversalReadiness(oneRight, {
      core: 25,
      type1: 25,
      type2: 25,
      type3: 25,
    });
    expect(univ.overall).toBe(0);
    expect(univ.bySection.core).toBe(4);
  });

  it('clears Mistakes Deck only after 2 distinct sessions and resets on miss', () => {
    let mistakes: MistakesState = {};

    // Miss in session s1
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', false, 's1', 100);
    expect(mistakes['core-001']?.wrongCount).toBe(1);
    expect(mistakes['core-001']?.consecutiveCorrectSessions).toBe(0);

    // Correct in SAME session s1 -> ignored
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', true, 's1', 200);
    expect(mistakes['core-001']?.consecutiveCorrectSessions).toBe(0);

    // Correct in s2 -> 1/2
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', true, 's2', 300);
    expect(mistakes['core-001']?.consecutiveCorrectSessions).toBe(1);

    // Correct again in SAME session s2 -> still 1/2
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', true, 's2', 400);
    expect(mistakes['core-001']?.consecutiveCorrectSessions).toBe(1);

    // Wrong in s3 -> resets consecutiveCorrectSessions to 0
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', false, 's3', 500);
    expect(mistakes['core-001']?.wrongCount).toBe(2);
    expect(mistakes['core-001']?.consecutiveCorrectSessions).toBe(0);

    // Correct in s4 (1/2), then s5 (2/2) -> cleared!
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', true, 's4', 600);
    expect(mistakes['core-001']?.consecutiveCorrectSessions).toBe(1);
    mistakes = updateMistakesForAnswer(mistakes, 'core-001', true, 's5', 700);
    expect(mistakes['core-001']).toBeUndefined();
  });

  it('counts only first answer per question in a session and computes timestamp timer', () => {
    let state = createEmptyState();
    state = recordSessionAttempt(state, {
      questionId: 'core-002',
      section: 'core',
      correct: false,
      sessionId: 'study-1',
      mode: 'study',
      ts: 1000,
    });
    // Second answer in same session is ignored
    state = recordSessionAttempt(state, {
      questionId: 'core-002',
      section: 'core',
      correct: true,
      sessionId: 'study-1',
      mode: 'study',
      ts: 1100,
    });
    expect(state.attempts).toHaveLength(1);
    expect(state.attempts[0]?.correct).toBe(false);

    expect(computeRemainingSeconds(10000, null, 20000)).toBeNull();
    expect(computeRemainingSeconds(10000, 1800, 10000 + 305_000)).toBe(1495);
    expect(computeRemainingSeconds(10000, 1800, 10000 + 2_000_000)).toBe(0);
  });

  it('produces stable permutations from deterministicOptionOrder for a session and question', () => {
    const order1 = deterministicOptionOrder('sess-a', 'core-001');
    const order2 = deterministicOptionOrder('sess-a', 'core-001');
    expect(order1).toEqual(order2);
    expect([...order1].sort()).toEqual(['A', 'B', 'C', 'D']);
  });

  it('builds and grades custom multi-section retake mocks and targeted readiness', () => {
    const bank: Question[] = [];
    const byId: Record<string, Question> = {};
    for (const sec of ['core', 'type1', 'type2', 'type3'] as const) {
      for (let i = 1; i <= 10; i += 1) {
        const q = makeQuestion(sec, i, 'A');
        bank.push(q);
        byId[q.id] = q;
      }
    }

    const customDraft = buildExamDraft({
      mode: 'custom',
      sections: ['core', 'type2'],
      allQuestions: bank,
      durationSec: null,
      sessionId: 'retake-1',
      rng: createSeededRng(12),
    });

    expect(customDraft.sections).toEqual(['core', 'type2']);
    expect(customDraft.questionIds).toHaveLength(20);
    expect(customDraft.questionIds.every((id) => id.startsWith('core-') || id.startsWith('type2-'))).toBe(true);

    const answers = Object.fromEntries(customDraft.questionIds.map((id) => [id, 'A' as OptionId]));
    const result = gradeExam({ ...customDraft, answers }, byId, 5000);
    expect(result.passed).toBe(true);
    expect(result.earnedCertifications).toEqual(['Core', 'Type II']);

    const attempts = [
      { questionId: 'core-001', section: 'core' as const, correct: true, sessionId: 's1', mode: 'study' as const, ts: 10 },
      { questionId: 'type2-001', section: 'type2' as const, correct: false, sessionId: 's1', mode: 'study' as const, ts: 20 },
    ];
    const targeted = computeTargetedReadiness(attempts, { core: 10, type1: 10, type2: 10, type3: 10 }, ['core', 'type2']);
    expect(targeted.weakestSection).toBe('type2');
    expect(targeted.overall).toBe(0);

    const summary = summarizeReadiness(attempts, [result], { core: 10, type1: 10, type2: 10, type3: 10 });
    expect(summary.totalAttempts).toBe(2);
    expect(summary.recentMockScores).toHaveLength(1);
  });
});
