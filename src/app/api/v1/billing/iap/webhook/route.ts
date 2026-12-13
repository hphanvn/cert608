import { z } from 'zod';
import { constantTimeEqualHex } from '@/lib/auth/signing';
import { AppError } from '@/server/http/errors';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IapWebhookSchema = z.object({
  provider: z.enum(['apple_iap', 'google_play']),
  eventId: z.string().trim().min(1),
  eventType: z.enum(['REFUND', 'REVOKE']),
  externalTransactionId: z.string().trim().min(1),
});

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    const expectedSecret = process.env.IAP_WEBHOOK_SHARED_SECRET?.trim();
    if (!expectedSecret) {
      throw new AppError(
        503,
        'iap_webhook_unavailable',
        'IAP webhook secret is not configured.',
      );
    }

    const provided = req.headers.get('x-cert608-iap-secret')?.trim();
    if (!provided || !constantTimeEqualHex(provided, expectedSecret)) {
      throw new AppError(401, 'unauthorized', 'Invalid IAP webhook secret.');
    }

    const body = await parseJsonBody(req, IapWebhookSchema);
    const store = getBackendStore();
    const nowMs = Date.now();
    const first = await store.recordWebhookEventOnce({
      provider: body.provider,
      externalEventId: body.eventId,
      eventType: body.eventType,
      nowMs,
    });

    if (!first) {
      return jsonOk({ received: true, duplicate: true }, req);
    }

    await store.revokeEntitlementsByExternalOrSub({
      externalId: body.externalTransactionId,
      reason: `iap_${body.eventType.toLowerCase()}`,
      nowMs,
    });

    return jsonOk({ received: true }, req);
  });
}
