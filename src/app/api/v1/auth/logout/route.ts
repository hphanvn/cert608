import { SESSION_COOKIE_NAME } from '@/lib/auth/signing';
import { getBackendStore } from '@/server/repositories';
import { jsonOk, optionsPreflight, withApiHandler } from '@/server/http/response';
import { resolveRequestAuth } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await resolveRequestAuth(req, store);
    if (auth) {
      await store.revokeSessionByTokenHash(auth.tokenHash, Date.now());
    }

    const res = jsonOk({ ok: true }, req);
    res.cookies.set(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 0,
    });
    return res;
  });
}
