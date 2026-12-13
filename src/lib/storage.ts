import { z } from 'zod';
import {
  ExamSectionSchema,
  OptionIdSchema,
} from '@/lib/questionSchema';
import type { PersistedStateV1 } from '@/types/exam';

export const STORAGE_KEY = 'cert608_state_v1';
export const CORRUPT_BACKUP_KEY = 'cert608_state_corrupt_backup';

const AttemptRecordSchema = z.object({
  questionId: z.string(),
  section: ExamSectionSchema,
  correct: z.boolean(),
  sessionId: z.string(),
  mode: z.enum(['study', 'diagnostic', 'section', 'universal', 'mistakes']),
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
  mode: z.enum(['diagnostic', 'section', 'universal']),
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
  mode: z.enum(['diagnostic', 'section', 'universal']),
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

export const PersistedStateV1Schema = z.object({
  version: z.literal(1),
  attempts: z.array(AttemptRecordSchema).max(5000),
  mistakes: z.record(z.string(), MistakeItemSchema),
  bookmarks: z.array(z.string()),
  activeExamDraft: ActiveExamDraftSchema.nullable(),
  examHistory: z.array(ExamResultSchema).max(50),
  onboardingDismissed: z.boolean().default(false),
  bankUpdateNoticeDismissed: z.boolean().default(false),
});

export function createEmptyState(): PersistedStateV1 {
  return {
    version: 1,
    attempts: [],
    mistakes: {},
    bookmarks: [],
    activeExamDraft: null,
    examHistory: [],
    onboardingDismissed: false,
    bankUpdateNoticeDismissed: false,
  };
}

const migrations: Record<number, (raw: Record<string, unknown>) => unknown> = {
  1: (raw) => raw,
};

function sanitizePersistedState(raw: unknown): PersistedStateV1 | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const version = typeof obj.version === 'number' ? obj.version : 1;
  const migrate = migrations[version];
  const migrated = migrate ? migrate(obj) : obj;

  const parsed = PersistedStateV1Schema.safeParse(migrated);
  if (!parsed.success) return null;

  // Return strictly the validated fields; never allow entitlement fields in local state.
  return {
    version: 1,
    attempts: parsed.data.attempts,
    mistakes: parsed.data.mistakes,
    bookmarks: [...new Set(parsed.data.bookmarks)],
    activeExamDraft: parsed.data.activeExamDraft,
    examHistory: parsed.data.examHistory,
    onboardingDismissed: parsed.data.onboardingDismissed,
    bankUpdateNoticeDismissed: parsed.data.bankUpdateNoticeDismissed,
  };
}

export function loadPersistedState(storage?: Storage): {
  state: PersistedStateV1;
  recoveredFromCorruption: boolean;
} {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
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
  state: PersistedStateV1,
  storage?: Storage,
): void {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return;

  const clean = sanitizePersistedState(state) ?? createEmptyState();
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function clearPersistedState(storage?: Storage): PersistedStateV1 {
  const fresh = createEmptyState();
  savePersistedState(fresh, storage);
  return fresh;
}

export function exportBackupJson(state: PersistedStateV1): string {
  const clean = sanitizePersistedState(state) ?? createEmptyState();
  return JSON.stringify(clean, null, 2);
}

export function importBackupJson(rawJson: string): PersistedStateV1 {
  const parsed: unknown = JSON.parse(rawJson);
  const clean = sanitizePersistedState(parsed);
  if (!clean) {
    throw new Error('Invalid Cert608 backup file format.');
  }
  return clean;
}
