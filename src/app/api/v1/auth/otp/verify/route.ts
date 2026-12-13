import { z } from 'zod';
import { buildSessionCookieAttributes } from '@/lib/auth/signing';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { verifyAccountOtp } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OtpVerifySchema = z.object({
  email: z.string().trim().email(),
  code: z.string().trim().regex(/^\d{6}$/, 'Code must be 6 digits.'),
  challengeToken: z.string().trim().min(1),
  clientType: z.enum(['web', 'ios', 'android']).optional().default('web'),
  deviceLabel: z.string().trim().max(80).nullable().optional(),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    const body = await parseJsonBody(req, OtpVerifySchema);
    const result = await verifyAccountOtp({
      email: body.email,
      code: body.code,
      challengeToken: body.challengeToken,
      clientType: body.clientType,
      deviceLabel: body.deviceLabel ?? null,
    });

    const isMobile = body.clientType === 'ios' || body.clientType === 'android';
    const res = jsonOk(
      {
        user: result.user,
        entitlement: result.entitlement,
        sessionExpiresAt: result.sessionExpiresAt,
        // Native mobile clients store the Bearer token in Keychain / EncryptedSharedPreferences.
        ...(isMobile ? { sessionToken: result.sessionToken } : {}),
      },
      req,
    );

    const cookieAttrs = buildSessionCookieAttributes(
      result.sessionExpiresAt,
      Date.now(),
      process.env.NODE_ENV === 'production',
    );
    res.cookies.set(cookieAttrs.name, result.sessionToken, cookieAttrs);
    return res;
  });
}
