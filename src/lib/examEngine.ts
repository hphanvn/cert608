import type {
  ActiveExamDraft,
  AttemptRecord,
  BankCounts,
  ExamMode,
  ExamResult,
  ExamSection,
  MistakesState,
  OptionId,
  PersistedStateV2,
  Question,
  QuestionOption,
  ReadinessSummary,
  SectionGrade,
  TopicAccuracy,
} from '@/types/exam';

export const ALL_SECTIONS: readonly ExamSection[] = ['core', 'type1', 'type2', 'type3'];
const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'];
const MAX_ATTEMPTS_HISTORY = 5000;

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Matches EPA's 70% section pass threshold using exact integer math.
 */
export function passMark(count: number): number {
  if (count <= 0) return 0;
  return Math.ceil((count * 7) / 10);
}

export function getOrderedOptions(
  question: Question,
  optionOrder?: readonly OptionId[],
): QuestionOption[] {
  const order =
    optionOrder && optionOrder.length === 4 ? optionOrder : OPTION_IDS;
  const map = new Map(question.options.map((opt) => [opt.id, opt]));
  return order
    .map((id) => map.get(id))
    .filter((opt): opt is QuestionOption => Boolean(opt));
}

export function deterministicOptionOrder(
  sessionId: string,
  questionId: string,
): OptionId[] {
  const key = `${sessionId}:${questionId}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  return shuffleArray(OPTION_IDS, rng);
}

export interface BuildExamDraftInput {
  mode: ExamMode;
  section?: ExamSection;
  sections?: ExamSection[];
  allQuestions: readonly Question[];
  durationSec: number | null;
  sessionId?: string;
  nowMs?: number;
  rng?: () => number;
}

export function buildExamDraft({
  mode,
  section,
  sections: customSections,
  allQuestions,
  durationSec,
  sessionId = crypto.randomUUID(),
  nowMs = Date.now(),
  rng = Math.random,
}: BuildExamDraftInput): ActiveExamDraft {
  const sections: ExamSection[] =
    mode === 'section'
      ? [section ?? 'core']
      : mode === 'custom' && customSections && customSections.length > 0
        ? ALL_SECTIONS.filter((s) => customSections.includes(s))
        : [...ALL_SECTIONS];
  const perSectionTarget = mode === 'diagnostic' ? 5 : 25;

  const chosenQuestions: Question[] = [];
  const optionOrder: Record<string, OptionId[]> = {};

  for (const sec of sections) {
    const pool = allQuestions.filter((q) => {
      if (q.section !== sec) return false;
      if (q.examScope !== 'exam') return false;
      if (mode === 'diagnostic' && !q.isFreePreview) return false;
      return true;
    });

    const selected = shuffleArray(pool, rng).slice(0, perSectionTarget);
    for (const q of selected) {
      chosenQuestions.push(q);
      optionOrder[q.id] = shuffleArray(OPTION_IDS, rng);
    }
  }

  return {
    sessionId,
    mode,
    sections,
    questionIds: chosenQuestions.map((q) => q.id),
    optionOrder,
    answers: {},
    flagged: [],
    startedAt: nowMs,
    durationSec,
    currentIndex: 0,
  };
}

export function computeRemainingSeconds(
  startedAt: number,
  durationSec: number | null,
  nowMs: number = Date.now(),
): number | null {
  if (durationSec === null) return null;
  const elapsed = Math.max(0, Math.floor((nowMs - startedAt) / 1000));
  return Math.max(0, durationSec - elapsed);
}

export function gradeExam(
  draft: ActiveExamDraft,
  questionsById: Record<string, Question>,
  completedAt: number = Date.now(),
): ExamResult {
  const targetPoolSize = draft.mode === 'diagnostic' ? 5 : 25;
  const sectionGrades: SectionGrade[] = [];
  const missedQuestionIds: string[] = [];
  const topicCounts = new Map<string, { correct: number; total: number }>();

  const questionsInDraft = draft.questionIds
    .map((id) => questionsById[id])
    .filter((q): q is Question => Boolean(q));

  for (const sec of draft.sections) {
    const secQuestions = questionsInDraft.filter((q) => q.section === sec);
    let correct = 0;

    for (const q of secQuestions) {
      const chosen = draft.answers[q.id];
      const isCorrect = chosen === q.correctOptionId;
      if (isCorrect) {
        correct += 1;
      } else {
        missedQuestionIds.push(q.id);
      }

      const prevTopic = topicCounts.get(q.topic) ?? { correct: 0, total: 0 };
      topicCounts.set(q.topic, {
        correct: prevTopic.correct + (isCorrect ? 1 : 0),
        total: prevTopic.total + 1,
      });
    }

    const total = secQuestions.length;
    const pm = passMark(total);
    sectionGrades.push({
      section: sec,
      total,
      correct,
      passMark: pm,
      passed: total > 0 && correct >= pm,
      targetPoolSize,
    });
  }

  const passed =
    sectionGrades.length > 0 && sectionGrades.every((sg) => sg.passed);

  const earnedCertifications: string[] = [];
  const coreGrade = sectionGrades.find((sg) => sg.section === 'core');
  if (coreGrade?.passed) {
    earnedCertifications.push('Core');
    const type1Passed =
      sectionGrades.find((sg) => sg.section === 'type1')?.passed ?? false;
    const type2Passed =
      sectionGrades.find((sg) => sg.section === 'type2')?.passed ?? false;
    const type3Passed =
      sectionGrades.find((sg) => sg.section === 'type3')?.passed ?? false;

    if (type1Passed) earnedCertifications.push('Type I');
    if (type2Passed) earnedCertifications.push('Type II');
    if (type3Passed) earnedCertifications.push('Type III');
    if (type1Passed && type2Passed && type3Passed) {
      earnedCertifications.push('Universal');
    }
  }

  const topicBreakdown: TopicAccuracy[] = [...topicCounts.entries()]
    .map(([topic, stats]) => ({
      topic,
      correct: stats.correct,
      total: stats.total,
    }))
    .sort((a, b) => a.correct / a.total - b.correct / b.total);

  return {
    sessionId: draft.sessionId,
    mode: draft.mode,
    completedAt,
    passed,
    sectionGrades,
    earnedCertifications,
    topicBreakdown,
    missedQuestionIds,
    answers: { ...draft.answers },
    optionOrder: { ...draft.optionOrder },
  };
}

export function computeSectionReadiness(
  attempts: readonly AttemptRecord[],
  section: ExamSection,
  totalQuestionsInSectionInFullBank: number,
): number {
  const coverageTarget = Math.min(25, totalQuestionsInSectionInFullBank);
  if (coverageTarget <= 0) return 0;

  const sectionAttempts = attempts.filter((a) => a.section === section);
  if (sectionAttempts.length === 0) return 0;

  const recent = sectionAttempts.slice(-25);
  const recentAccuracy =
    recent.filter((a) => a.correct).length / recent.length;
  const uniqueAnswered = new Set(sectionAttempts.map((a) => a.questionId)).size;
  const coverage = Math.min(1, uniqueAnswered / coverageTarget);

  return Math.round(recentAccuracy * coverage * 100);
}

export function computeUniversalReadiness(
  attempts: readonly AttemptRecord[],
  bankCounts: BankCounts,
): {
  overall: number;
  bySection: Record<ExamSection, number>;
  weakestSection: ExamSection;
} {
  const bySection: Record<ExamSection, number> = {
    core: computeSectionReadiness(attempts, 'core', bankCounts.core),
    type1: computeSectionReadiness(attempts, 'type1', bankCounts.type1),
    type2: computeSectionReadiness(attempts, 'type2', bankCounts.type2),
    type3: computeSectionReadiness(attempts, 'type3', bankCounts.type3),
  };

  let weakestSection: ExamSection = 'core';
  let minScore = bySection.core;
  for (const sec of ALL_SECTIONS) {
    if (bySection[sec] < minScore) {
      minScore = bySection[sec];
      weakestSection = sec;
    }
  }

  return {
    overall: minScore,
    bySection,
    weakestSection,
  };
}

export function computeTargetedReadiness(
  attempts: readonly AttemptRecord[],
  bankCounts: BankCounts,
  targetSections: readonly ExamSection[],
): {
  overall: number;
  bySection: Record<ExamSection, number>;
  weakestSection: ExamSection;
} {
  const universal = computeUniversalReadiness(attempts, bankCounts);
  const active =
    targetSections.length > 0
      ? ALL_SECTIONS.filter((s) => targetSections.includes(s))
      : [...ALL_SECTIONS];

  let weakestSection: ExamSection = active[0] ?? 'core';
  let minScore = universal.bySection[weakestSection];
  for (const sec of active) {
    if (universal.bySection[sec] < minScore) {
      minScore = universal.bySection[sec];
      weakestSection = sec;
    }
  }

  return {
    overall: minScore,
    bySection: universal.bySection,
    weakestSection,
  };
}

export function summarizeReadiness(
  attempts: readonly AttemptRecord[],
  examHistory: readonly ExamResult[],
  bankCounts: BankCounts,
): ReadinessSummary {
  const universal = computeUniversalReadiness(attempts, bankCounts);
  const uniqueAnsweredBySection: Record<ExamSection, number> = {
    core: new Set(attempts.filter((a) => a.section === 'core').map((a) => a.questionId)).size,
    type1: new Set(attempts.filter((a) => a.section === 'type1').map((a) => a.questionId)).size,
    type2: new Set(attempts.filter((a) => a.section === 'type2').map((a) => a.questionId)).size,
    type3: new Set(attempts.filter((a) => a.section === 'type3').map((a) => a.questionId)).size,
  };

  return {
    overall: universal.overall,
    bySection: universal.bySection,
    weakestSection: universal.weakestSection,
    totalAttempts: attempts.length,
    uniqueAnsweredBySection,
    recentMockScores: examHistory.slice(0, 5).map((r) => ({
      sessionId: r.sessionId,
      mode: r.mode,
      completedAt: r.completedAt,
      passed: r.passed,
      earnedCertifications: r.earnedCertifications,
    })),
  };
}

export function updateMistakesForAnswer(
  mistakes: MistakesState,
  questionId: string,
  correct: boolean,
  sessionId: string,
  nowMs: number = Date.now(),
): MistakesState {
  const existing = mistakes[questionId];

  if (!correct) {
    return {
      ...mistakes,
      [questionId]: {
        questionId,
        wrongCount: (existing?.wrongCount ?? 0) + 1,
        consecutiveCorrectSessions: 0,
        lastWrongSessionId: sessionId,
        lastCorrectSessionId: null,
        updatedAt: nowMs,
      },
    };
  }

  if (!existing) {
    return mistakes;
  }

  if (
    sessionId === existing.lastWrongSessionId ||
    sessionId === existing.lastCorrectSessionId
  ) {
    return mistakes;
  }

  const nextConsecutive = existing.consecutiveCorrectSessions + 1;
  if (nextConsecutive >= 2) {
    const nextState = { ...mistakes };
    delete nextState[questionId];
    return nextState;
  }

  return {
    ...mistakes,
    [questionId]: {
      ...existing,
      consecutiveCorrectSessions: nextConsecutive,
      lastCorrectSessionId: sessionId,
      updatedAt: nowMs,
    },
  };
}

export function recordSessionAttempt(
  state: PersistedStateV2,
  record: AttemptRecord,
): PersistedStateV2 {
  // Only the FIRST answer to a question within a session counts.
  const alreadyAnsweredInSession = state.attempts.some(
    (a) => a.sessionId === record.sessionId && a.questionId === record.questionId,
  );
  if (alreadyAnsweredInSession) {
    return state;
  }

  const nextAttempts = [...state.attempts, record].slice(-MAX_ATTEMPTS_HISTORY);
  const nextMistakes = updateMistakesForAnswer(
    state.mistakes,
    record.questionId,
    record.correct,
    record.sessionId,
    record.ts,
  );

  return {
    ...state,
    attempts: nextAttempts,
    mistakes: nextMistakes,
  };
}

export function recordExamSubmission(
  state: PersistedStateV2,
  draft: ActiveExamDraft,
  questionsById: Record<string, Question>,
  completedAt: number = Date.now(),
): { nextState: PersistedStateV2; result: ExamResult } {
  const result = gradeExam(draft, questionsById, completedAt);
  let nextState = state;

  for (const qId of draft.questionIds) {
    const q = questionsById[qId];
    if (!q) continue;
    const correct = draft.answers[qId] === q.correctOptionId;
    nextState = recordSessionAttempt(nextState, {
      questionId: qId,
      section: q.section,
      correct,
      sessionId: draft.sessionId,
      mode: draft.mode,
      ts: completedAt,
    });
  }

  return {
    result,
    nextState: {
      ...nextState,
      activeExamDraft: null,
      examHistory: [result, ...nextState.examHistory].slice(0, 50),
    },
  };
}
