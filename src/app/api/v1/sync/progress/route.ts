import { z } from 'zod';
import { PersistedStateV2Schema, sanitizePersistedState } from '@/lib/storage';
import { mergeStudyStates } from '@/lib/syncMerge';
import { AppError } from '@/server/http/errors';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { requireRequestAuth } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SyncPutSchema = z.object({
  state: PersistedStateV2Schema,
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const snap = await store.getProgressSnapshot(auth.user.id);

    return jsonOk(
      {
        state: snap?.state ?? null,
        revision: snap?.revision ?? 0,
        updatedAt: snap?.updatedAt ?? null,
      },
      req,
    );
  });
}

export async function PUT(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const body = await parseJsonBody(req, SyncPutSchema);
    const cleanClient = sanitizePersistedState(body.state);
    if (!cleanClient) {
      throw new AppError(400, 'invalid_state', 'Invalid study state payload.');
    }

    const nowMs = Date.now();
    const existing = await store.getProgressSnapshot(auth.user.id);
    const merged = existing
      ? mergeStudyStates(existing.state, cleanClient)
      : {
          ...cleanClient,
          syncRevision: Math.max(1, cleanClient.syncRevision),
        };
    const nextState = {
      ...merged,
      lastSyncedAt: nowMs,
    };

    const saved = await store.saveProgressSnapshot(
      auth.user.id,
      nextState,
      nextState.syncRevision,
      nowMs,
    );

    return jsonOk(
      {
        state: saved.state,
        revision: saved.revision,
        updatedAt: saved.updatedAt,
      },
      req,
    );
  });
}
