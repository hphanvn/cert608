import 'server-only';
import { summarizeReadiness } from '@/lib/examEngine';
import { getFullBankCountsServer } from '@/lib/questionRepository.server';
import { sanitizePersistedState } from '@/lib/storage';
import { AppError } from '@/server/http/errors';
import { getBackendStore } from '@/server/repositories';
import { generateReadableCode } from '@/server/repositories/memoryStore';
import type { BackendStore } from '@/server/repositories/types';
import type { PersistedStateV2, ReadinessReportRecord } from '@/types/exam';

export async function createVerifiableReadinessReport(params: {
  candidateName: string;
  userId: string | null;
  deviceState?: unknown;
  store?: BackendStore;
  nowMs?: number;
}): Promise<ReadinessReportRecord> {
  const store = params.store ?? getBackendStore();
  const nowMs = params.nowMs ?? Date.now();
  const bankCounts = getFullBankCountsServer();

  let targetState: PersistedStateV2 | null = null;
  let source: 'verified_account' | 'device_snapshot' = 'device_snapshot';

  if (params.userId) {
    const snap = await store.getProgressSnapshot(params.userId);
    if (snap) {
      targetState = snap.state;
      source = 'verified_account';
    }
  }

  if (!targetState && params.deviceState) {
    targetState = sanitizePersistedState(params.deviceState);
  }

  if (!targetState) {
    throw new AppError(
      400,
      'missing_progress',
      'No study progress available to generate a readiness report.',
    );
  }

  const summary = summarizeReadiness(
    targetState.attempts,
    targetState.examHistory,
    bankCounts,
  );

  const reportCode = generateReadableCode('RPT');
  return store.createReadinessReport({
    reportCode,
    userId: params.userId,
    candidateName: params.candidateName.trim().slice(0, 80) || 'HVAC Technician',
    source,
    summary,
    nowMs,
  });
}
