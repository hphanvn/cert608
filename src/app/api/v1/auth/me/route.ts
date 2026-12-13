import { z } from 'zod';
import { getBackendStore } from '@/server/repositories';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import {
  requireRequestAuth,
  resolveEffectiveEntitlement,
  resolveRequestAuth,
  toPublicUser,
} from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ProfilePatchSchema = z.object({
  displayName: z.string().trim().max(80).nullable().optional(),
  preferredLocale: z.enum(['en', 'es']).optional(),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await resolveRequestAuth(req, store);
    const { entitlement } = await resolveEffectiveEntitlement(req, store);

    if (!auth) {
      return jsonOk(
        {
          authenticated: false,
          user: null,
          entitlement,
          teams: [],
        },
        req,
      );
    }

    const teams = await store.listTeamsForUser(auth.user.id);
    return jsonOk(
      {
        authenticated: true,
        user: toPublicUser(auth.user),
        entitlement,
        teams,
      },
      req,
    );
  });
}

export async function PATCH(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const body = await parseJsonBody(req, ProfilePatchSchema);
    const updated = await store.updateUserProfile(auth.user.id, body);
    return jsonOk(
      {
        user: updated ? toPublicUser(updated) : toPublicUser(auth.user),
      },
      req,
    );
  });
}
