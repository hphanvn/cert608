import type {
  AttemptRecord,
  DrillStats,
  ExamResult,
  MistakesState,
  PersistedStateV2,
} from '@/types/exam';

const MAX_ATTEMPTS = 5000;
const MAX_EXAM_HISTORY = 50;

function mergeAttempts(
  a: readonly AttemptRecord[],
  b: readonly AttemptRecord[],
): AttemptRecord[] {
  const seen = new Map<string, AttemptRecord>();
  for (const item of [...a, ...b]) {
    const key = `${item.sessionId}:${item.questionId}`;
    const existing = seen.get(key);
    if (!existing || item.ts < existing.ts) {
      seen.set(key, item);
    }
  }
  return [...seen.values()]
    .sort((x, y) => x.ts - y.ts)
    .slice(-MAX_ATTEMPTS);
}

function mergeMistakes(a: MistakesState, b: MistakesState): MistakesState {
  const merged: MistakesState = { ...a };
  for (const [qId, item] of Object.entries(b)) {
    const existing = merged[qId];
    if (!existing || item.updatedAt > existing.updatedAt) {
      merged[qId] = item;
    }
  }
  return merged;
}

function mergeExamHistory(
  a: readonly ExamResult[],
  b: readonly ExamResult[],
): ExamResult[] {
  const bySession = new Map<string, ExamResult>();
  for (const item of [...a, ...b]) {
    const existing = bySession.get(item.sessionId);
    if (!existing || item.completedAt > existing.completedAt) {
      bySession.set(item.sessionId, item);
    }
  }
  return [...bySession.values()]
    .sort((x, y) => y.completedAt - x.completedAt)
    .slice(0, MAX_EXAM_HISTORY);
}

function mergeDrillStats(a: DrillStats, b: DrillStats): DrillStats {
  return {
    table1BestScore: Math.max(a.table1BestScore, b.table1BestScore),
    table1BestStreak: Math.max(a.table1BestStreak, b.table1BestStreak),
    table1TotalCorrect: Math.max(a.table1TotalCorrect, b.table1TotalCorrect),
    ptChallengesSolved: [
      ...new Set([...a.ptChallengesSolved, ...b.ptChallengesSolved]),
    ],
    mythsCompleted: [...new Set([...a.mythsCompleted, ...b.mythsCompleted])],
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

/**
 * Deterministic CRDT-style merge for offline-first Web + iOS/Android study progress.
 * Never touches entitlement data.
 */
export function mergeStudyStates(
  server: PersistedStateV2,
  client: PersistedStateV2,
): PersistedStateV2 {
  const clientNewerGoal = client.studyGoal.updatedAt >= server.studyGoal.updatedAt;
  const activeDraft =
    client.activeExamDraft && server.activeExamDraft
      ? client.activeExamDraft.startedAt >= server.activeExamDraft.startedAt
        ? client.activeExamDraft
        : server.activeExamDraft
      : client.activeExamDraft ?? server.activeExamDraft;

  return {
    version: 2,
    attempts: mergeAttempts(server.attempts, client.attempts),
    mistakes: mergeMistakes(server.mistakes, client.mistakes),
    bookmarks: [...new Set([...server.bookmarks, ...client.bookmarks])],
    activeExamDraft: activeDraft,
    examHistory: mergeExamHistory(server.examHistory, client.examHistory),
    onboardingDismissed: server.onboardingDismissed || client.onboardingDismissed,
    bankUpdateNoticeDismissed:
      server.bankUpdateNoticeDismissed || client.bankUpdateNoticeDismissed,
    locale: clientNewerGoal ? client.locale : server.locale,
    studyGoal: clientNewerGoal ? client.studyGoal : server.studyGoal,
    drillStats: mergeDrillStats(server.drillStats, client.drillStats),
    syncRevision: Math.max(server.syncRevision, client.syncRevision) + 1,
    lastSyncedAt: Math.max(
      server.lastSyncedAt ?? 0,
      client.lastSyncedAt ?? 0,
    ) || null,
  };
}
