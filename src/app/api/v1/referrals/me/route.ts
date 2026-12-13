import { getAppUrl } from '@/lib/billing/stripe';
import { jsonOk, optionsPreflight, withApiHandler } from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { resolveEffectiveEntitlement } from '@/server/services/authService';
import { getMyReferralSummary } from '@/server/services/referralService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const { entitlement, user, cookiePayload } =
      await resolveEffectiveEntitlement(req, store);

    const summary = await getMyReferralSummary({
      userId: user?.id ?? cookiePayload?.userId ?? null,
      email: user?.email ?? null,
      entitlement,
      externalId: cookiePayload?.externalId ?? null,
      appUrl: getAppUrl(req),
      store,
    });

    const res = jsonOk(summary, req);
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  });
}
