import { AppError } from '@/server/http/errors';
import {
  jsonOk,
  optionsPreflight,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { requireRequestAuth } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ teamId: string; memberId: string }> },
) {
  return withApiHandler(req, async () => {
    const { teamId, memberId } = await context.params;
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const membership = await store.getTeamMembership(teamId, auth.user.id);
    if (
      !membership ||
      (membership.role !== 'owner' && membership.role !== 'manager')
    ) {
      throw new AppError(403, 'forbidden', 'Insufficient team permissions.');
    }

    const removed = await store.revokeTeamMemberTx({
      teamId,
      memberId,
      nowMs: Date.now(),
    });
    if (!removed) {
      throw new AppError(404, 'member_not_found', 'Team member not found.');
    }
    return jsonOk({ ok: true }, req);
  });
}
