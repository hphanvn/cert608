import { checkRateLimit, getClientIp } from '@/lib/billing/rateLimit';
import { AppError } from '@/server/http/errors';
import { jsonOk, optionsPreflight, withApiHandler } from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { resolveRequestAuth } from '@/server/services/authService';
import { validateReferralCodeForUser } from '@/server/services/referralService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const ip = getClientIp(req);
    const rl = await checkRateLimit({
      key: `rl:ref_validate:ip:${ip}`,
      limit: 60,
      windowSeconds: 3600,
    });
    if ((rl.configured || process.env.NODE_ENV !== 'production') && !rl.allowed) {
      throw new AppError(
        429,
        'rate_limited',
        'Too many referral code checks. Please try again later.',
      );
    }

    const url = new URL(req.url);
    const code = url.searchParams.get('code') ?? '';
    const store = getBackendStore();

    let buyerEmail: string | null = null;
    let buyerUserId: string | null = null;
    try {
      const auth = await resolveRequestAuth(req, store);
      buyerEmail = auth?.user.email ?? null;
      buyerUserId = auth?.user.id ?? null;
    } catch {
      // Guest validation works without auth
    }

    const result = await validateReferralCodeForUser({
      code,
      buyerEmail,
      buyerUserId,
      store,
    });

    const res = jsonOk(result, req);
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  });
}
