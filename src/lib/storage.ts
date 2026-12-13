import { z } from 'zod';
import { ExamSectionSchema, OptionIdSchema } from '@/lib/questionSchema';
import type {
  DrillStats,
  ExamSection,
  PersistedStateV2,
  StudyGoal,
  StudyGoalPreset,
} from '@/types/exam';

export const STORAGE_KEY = 'cert608_state_v1';
export const CORRUPT_BACKUP_KEY = 'cert608_state_corrupt_backup';

export const PRESET_SECTIONS: Record<
  Exclude<StudyGoalPreset, 'custom'>,
  ExamSection[]
> = {
  universal: ['core', 'type1', 'type2', 'type3'],
  core_type1: ['core', 'type1'],
  core_type2: ['core', 'type2'],
  core_type3: ['core', 'type3'],
};

export function createDefaultStudyGoal(nowMs: number = 0): StudyGoal {
  return {
    preset: 'universal',
    targetSections: ['core', 'type1', 'type2', 'type3'],
    examDateIso: null,
    updatedAt: nowMs,
  };
}

export function createDefaultDrillStats(nowMs: number = 0): DrillStats {
  return {
    table1BestScore: 0,
    table1BestStreak: 0,
    table1TotalCorrect: 0,
    ptChallengesSolved: [],
    mythsCompleted: [],
    updatedAt: nowMs,
  };
}

const AttemptRecordSchema = z.object({
  questionId: z.string(),
  section: ExamSectionSchema,
  correct: z.boolean(),
  sessionId: z.string(),
  mode: z.enum(['study', 'diagnostic', 'section', 'custom', 'universal', 'mistakes']),
  ts: z.number(),
});

const MistakeItemSchema = z.object({
  questionId: z.string(),
  wrongCount: z.number().int().min(1),
  consecutiveCorrectSessions: z.number().int().min(0),
  lastWrongSessionId: z.string().nullable(),
  lastCorrectSessionId: z.string().nullable(),
  updatedAt: z.number(),
});

const ActiveExamDraftSchema = z.object({
  sessionId: z.string(),
  mode: z.enum(['diagnostic', 'section', 'custom', 'universal']),
  sections: z.array(ExamSectionSchema),
  questionIds: z.array(z.string()),
  optionOrder: z.record(z.string(), z.array(OptionIdSchema)),
  answers: z.record(z.string(), OptionIdSchema),
  flagged: z.array(z.string()),
  startedAt: z.number(),
  durationSec: z.number().nullable(),
  currentIndex: z.number().int().min(0),
});

const SectionGradeSchema = z.object({
  section: ExamSectionSchema,
  total: z.number().int().min(0),
  correct: z.number().int().min(0),
  passMark: z.number().int().min(0),
  passed: z.boolean(),
  targetPoolSize: z.number().int().min(1),
});

const ExamResultSchema = z.object({
  sessionId: z.string(),
  mode: z.enum(['diagnostic', 'section', 'custom', 'universal']),
  completedAt: z.number(),
  passed: z.boolean(),
  sectionGrades: z.array(SectionGradeSchema),
  earnedCertifications: z.array(z.string()),
  topicBreakdown: z.array(
    z.object({
      topic: z.string(),
      correct: z.number().int().min(0),
      total: z.number().int().min(0),
    }),
  ),
  missedQuestionIds: z.array(z.string()),
  answers: z.record(z.string(), OptionIdSchema),
  optionOrder: z.record(z.string(), z.array(OptionIdSchema)),
});

const StudyGoalSchema = z.object({
  preset: z.enum(['universal', 'core_type1', 'core_type2', 'core_type3', 'custom']),
  targetSections: z.array(ExamSectionSchema).min(1),
  examDateIso: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  updatedAt: z.number(),
});

const DrillStatsSchema = z.object({
  table1BestScore: z.number().int().min(0),
  table1BestStreak: z.number().int().min(0),
  table1TotalCorrect: z.number().int().min(0),
  ptChallengesSolved: z.array(z.string()),
  mythsCompleted: z.array(z.string()),
  updatedAt: z.number(),
});

export const PersistedStateV2Schema = z.object({
  version: z.literal(2),
  attempts: z.array(AttemptRecordSchema).max(5000),
  mistakes: z.record(z.string(), MistakeItemSchema),
  bookmarks: z.array(z.string()),
  activeExamDraft: ActiveExamDraftSchema.nullable(),
  examHistory: z.array(ExamResultSchema).max(50),
  onboardingDismissed: z.boolean().default(false),
  bankUpdateNoticeDismissed: z.boolean().default(false),
  locale: z.enum(['en', 'es']).default('en'),
  studyGoal: StudyGoalSchema.default(() => createDefaultStudyGoal(0)),
  drillStats: DrillStatsSchema.default(() => createDefaultDrillStats(0)),
  syncRevision: z.number().int().min(0).default(0),
  lastSyncedAt: z.number().nullable().default(null),
});

export function createEmptyState(): PersistedStateV2 {
  return {
    version: 2,
    attempts: [],
    mistakes: {},
    bookmarks: [],
    activeExamDraft: null,
    examHistory: [],
    onboardingDismissed: false,
    bankUpdateNoticeDismissed: false,
    locale: 'en',
    studyGoal: createDefaultStudyGoal(0),
    drillStats: createDefaultDrillStats(0),
    syncRevision: 0,
    lastSyncedAt: null,
  };
}

const migrations: Record<number, (raw: Record<string, unknown>) => unknown> = {
  1: (raw) => ({
    ...raw,
    version: 2,
    locale: raw.locale === 'es' ? 'es' : 'en',
    studyGoal: raw.studyGoal ?? createDefaultStudyGoal(0),
    drillStats: raw.drillStats ?? createDefaultDrillStats(0),
    syncRevision: typeof raw.syncRevision === 'number' ? raw.syncRevision : 0,
    lastSyncedAt: typeof raw.lastSyncedAt === 'number' ? raw.lastSyncedAt : null,
  }),
  2: (raw) => raw,
};

export function sanitizePersistedState(raw: unknown): PersistedStateV2 | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const version = typeof obj.version === 'number' ? obj.version : 1;
  const migrate = migrations[version];
  const migrated = migrate ? migrate(obj) : obj;

  const parsed = PersistedStateV2Schema.safeParse(migrated);
  if (!parsed.success) return null;

  // Return strictly the validated fields; never allow entitlement fields in local state.
  return {
    version: 2,
    attempts: parsed.data.attempts,
    mistakes: parsed.data.mistakes,
    bookmarks: [...new Set(parsed.data.bookmarks)],
    activeExamDraft: parsed.data.activeExamDraft,
    examHistory: parsed.data.examHistory,
    onboardingDismissed: parsed.data.onboardingDismissed,
    bankUpdateNoticeDismissed: parsed.data.bankUpdateNoticeDismissed,
    locale: parsed.data.locale,
    studyGoal: {
      ...parsed.data.studyGoal,
      targetSections: [...new Set(parsed.data.studyGoal.targetSections)],
    },
    drillStats: {
      ...parsed.data.drillStats,
      ptChallengesSolved: [...new Set(parsed.data.drillStats.ptChallengesSolved)],
      mythsCompleted: [...new Set(parsed.data.drillStats.mythsCompleted)],
    },
    syncRevision: parsed.data.syncRevision,
    lastSyncedAt: parsed.data.lastSyncedAt,
  };
}

export function loadPersistedState(storage?: Storage): {
  state: PersistedStateV2;
  recoveredFromCorruption: boolean;
} {
  const store =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) {
    return { state: createEmptyState(), recoveredFromCorruption: false };
  }

  const rawText = store.getItem(STORAGE_KEY);
  if (!rawText) {
    return { state: createEmptyState(), recoveredFromCorruption: false };
  }

  try {
    const parsedJson: unknown = JSON.parse(rawText);
    const valid = sanitizePersistedState(parsedJson);
    if (valid) {
      return { state: valid, recoveredFromCorruption: false };
    }
  } catch {
    // Fall through to corruption backup recovery.
  }

  try {
    store.setItem(CORRUPT_BACKUP_KEY, rawText);
    store.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota issues.
  }

  return { state: createEmptyState(), recoveredFromCorruption: true };
}

export function savePersistedState(
  state: PersistedStateV2,
  storage?: Storage,
): void {
  const store =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return;

  const clean = sanitizePersistedState(state) ?? createEmptyState();
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function clearPersistedState(storage?: Storage): PersistedStateV2 {
  const fresh = createEmptyState();
  savePersistedState(fresh, storage);
  return fresh;
}

export function exportBackupJson(state: PersistedStateV2): string {
  const clean = sanitizePersistedState(state) ?? createEmptyState();
  return JSON.stringify(clean, null, 2);
}

export function importBackupJson(rawJson: string): PersistedStateV2 {
  const parsed: unknown = JSON.parse(rawJson);
  const clean = sanitizePersistedState(parsed);
  if (!clean) {
    throw new Error('Invalid Cert608 backup file format.');
  }
  return clean;
}
