import { getBackendStore } from '@/server/repositories';
import { jsonOk, withApiHandler } from '@/server/http/response';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const ok = await store.ping();
    return jsonOk(
      {
        status: ok ? 'ok' : 'degraded',
        store: store.kind,
        ts: Date.now(),
      },
      req,
    );
  });
}
