import { z } from 'zod';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { requireRequestAuth } from '@/server/services/authService';
import { createCohortSeatCode } from '@/server/services/teamService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateCodeSchema = z.object({
  cohortLabel: z.string().trim().max(60).nullable().optional(),
  maxUses: z.number().int().min(1).max(50).optional(),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ teamId: string }> },
) {
  return withApiHandler(req, async () => {
    const { teamId } = await context.params;
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const body = await parseJsonBody(req, CreateCodeSchema);

    const code = await createCohortSeatCode({
      teamId,
      requesterUserId: auth.user.id,
      cohortLabel: body.cohortLabel ?? null,
      maxUses: body.maxUses,
      store,
    });

    return jsonOk({ code }, req, 201);
  });
}
