import { z } from 'zod';
import {
  checkRateLimit,
  getClientIp,
  isUpstashConfigured,
} from '@/lib/billing/rateLimit';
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

const RedeemSchema = z.object({
  code: z.string().trim().min(4).max(32),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    if (process.env.NODE_ENV === 'production' && !isUpstashConfigured()) {
      throw new AppError(
        503,
        'redeem_unavailable',
        'Rate limiting is required in production.',
      );
    }

    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const ip = getClientIp(req);

    const ipLimit = await checkRateLimit({
      key: `team:redeem:ip:${ip}`,
      limit: 15,
      windowSeconds: 3600,
    });
    if (!ipLimit.allowed) {
      throw new AppError(
        429,
        'rate_limited',
        'Too many code redemption attempts. Try again later.',
      );
    }

    const body = await parseJsonBody(req, RedeemSchema);
    const result = await store.redeemSeatCodeTx({
      code: body.code,
      userId: auth.user.id,
      userEmail: auth.user.email,
      nowMs: Date.now(),
    });

    return jsonOk(
      {
        team: {
          id: result.team.id,
          name: result.team.name,
          role: result.member.role,
          seatLimit: result.team.seatLimit,
          seatsUsed: result.team.seatsUsed,
          expiresAt: result.team.expiresAt,
        },
        entitlement: {
          isPro: true,
          plan: result.entitlement.plan,
          expiresAt: result.entitlement.expiresAt,
          provider: result.entitlement.provider,
          teamId: result.team.id,
          teamName: result.team.name,
        },
      },
      req,
    );
  });
}
