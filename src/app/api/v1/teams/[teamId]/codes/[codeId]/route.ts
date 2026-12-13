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
  context: { params: Promise<{ teamId: string; codeId: string }> },
) {
  return withApiHandler(req, async () => {
    const { teamId, codeId } = await context.params;
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const membership = await store.getTeamMembership(teamId, auth.user.id);
    if (
      !membership ||
      (membership.role !== 'owner' && membership.role !== 'manager')
    ) {
      throw new AppError(403, 'forbidden', 'Insufficient team permissions.');
    }

    const revoked = await store.revokeTeamSeatCode(teamId, codeId, Date.now());
    if (!revoked) {
      throw new AppError(404, 'code_not_found', 'Seat code not found.');
    }
    return jsonOk({ ok: true }, req);
  });
}
