import { z } from 'zod';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { requireRequestAuth } from '@/server/services/authService';
import { verifyAndProvisionIapPurchase } from '@/server/services/iapService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IapVerifySchema = z.object({
  provider: z.enum(['apple_iap', 'google_play']),
  productId: z.string().trim().min(1),
  receiptToken: z.string().trim().min(1),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const body = await parseJsonBody(req, IapVerifySchema);

    const entitlement = await verifyAndProvisionIapPurchase({
      userId: auth.user.id,
      email: auth.user.email,
      provider: body.provider,
      productId: body.productId,
      receiptToken: body.receiptToken,
      store,
    });

    return jsonOk({ entitlement }, req);
  });
}
