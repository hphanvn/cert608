import { ALL_SECTIONS, computeTargetedReadiness } from '@/lib/examEngine';
import type {
  AttemptRecord,
  BankCounts,
  ExamSection,
  MistakesState,
  StudyGoal,
} from '@/types/exam';

export type RecommendedAction =
  | 'diagnostic'
  | 'mistakes'
  | 'study_weakest'
  | 'mock_exam';

export interface StudyPlanSummary {
  daysUntilExam: number | null;
  targetedReadiness: number;
  weakestTargetSection: ExamSection;
  dailyQuestionTarget: number;
  mistakesInTarget: number;
  remainingCoverageQuestions: number;
  recommendedAction: RecommendedAction;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseLocalDateMidnightMs(dateIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  const [y, m, d] = dateIso.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt.getTime();
}

export function computeStudyPlan(params: {
  goal: StudyGoal;
  attempts: readonly AttemptRecord[];
  mistakes: MistakesState;
  bankCounts: BankCounts;
  nowMs?: number;
}): StudyPlanSummary {
  const { goal, attempts, mistakes, bankCounts, nowMs = Date.now() } = params;
  const activeSections =
    goal.targetSections.length > 0
      ? ALL_SECTIONS.filter((s) => goal.targetSections.includes(s))
      : [...ALL_SECTIONS];

  const readiness = computeTargetedReadiness(
    attempts,
    bankCounts,
    activeSections,
  );

  let remainingCoverageQuestions = 0;
  for (const sec of activeSections) {
    const target = Math.min(25, bankCounts[sec]);
    const uniqueDone = new Set(
      attempts.filter((a) => a.section === sec).map((a) => a.questionId),
    ).size;
    remainingCoverageQuestions += Math.max(0, target - uniqueDone);
  }

  const activeSet = new Set<string>(activeSections);
  const mistakesInTarget = Object.values(mistakes).filter((m) => {
    const prefix = m.questionId.split('-')[0];
    return activeSet.has(prefix);
  }).length;

  let daysUntilExam: number | null = null;
  if (goal.examDateIso) {
    const targetMs = parseLocalDateMidnightMs(goal.examDateIso);
    if (targetMs !== null) {
      const today = new Date(nowMs);
      const todayMidnight = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
      ).getTime();
      daysUntilExam = Math.max(
        0,
        Math.round((targetMs - todayMidnight) / DAY_MS),
      );
    }
  }

  const effectiveDays =
    daysUntilExam === null ? 7 : Math.max(1, Math.min(30, daysUntilExam));
  const rawDaily = Math.ceil(
    (remainingCoverageQuestions + mistakesInTarget * 2) / effectiveDays,
  );
  const dailyQuestionTarget = Math.max(
    10,
    Math.min(60, rawDaily || 15),
  );

  let recommendedAction: RecommendedAction = 'study_weakest';
  if (attempts.length === 0) {
    recommendedAction = 'diagnostic';
  } else if (mistakesInTarget >= 3) {
    recommendedAction = 'mistakes';
  } else if (readiness.overall >= 75 && remainingCoverageQuestions === 0) {
    recommendedAction = 'mock_exam';
  }

  return {
    daysUntilExam,
    targetedReadiness: readiness.overall,
    weakestTargetSection: readiness.weakestSection,
    dailyQuestionTarget,
    mistakesInTarget,
    remainingCoverageQuestions,
    recommendedAction,
  };
}
