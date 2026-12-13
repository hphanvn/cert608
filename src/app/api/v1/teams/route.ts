import { z } from 'zod';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { requireRequestAuth } from '@/server/services/authService';
import { createDemoTeamForDev } from '@/server/services/teamService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateDemoTeamSchema = z.object({
  teamName: z.string().trim().min(2).max(80),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const teams = await store.listTeamsForUser(auth.user.id);
    return jsonOk({ teams }, req);
  });
}

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const body = await parseJsonBody(req, CreateDemoTeamSchema);
    const created = await createDemoTeamForDev({
      ownerUserId: auth.user.id,
      ownerEmail: auth.user.email,
      teamName: body.teamName,
      store,
    });
    return jsonOk(created, req, 201);
  });
}
