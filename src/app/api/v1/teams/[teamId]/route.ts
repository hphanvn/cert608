import {
  jsonOk,
  optionsPreflight,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { requireRequestAuth } from '@/server/services/authService';
import { getTeamDashboardData } from '@/server/services/teamService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(
  req: Request,
  context: { params: Promise<{ teamId: string }> },
) {
  return withApiHandler(req, async () => {
    const { teamId } = await context.params;
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const dashboard = await getTeamDashboardData({
      teamId,
      requesterUserId: auth.user.id,
      store,
    });
    return jsonOk(dashboard, req);
  });
}
