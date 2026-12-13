import 'server-only';
import { CRAM14_DURATION_MS, PASS90_DURATION_MS } from '@/lib/auth/signing';
import { AppError } from '@/server/http/errors';
import { getBackendStore } from '@/server/repositories';
import type { BackendStore } from '@/server/repositories/types';
import type { Entitlement, EntitlementPlan } from '@/types/exam';

export interface VerifiedIapReceipt {
  provider: 'apple_iap' | 'google_play';
  externalTransactionId: string;
  productId: string;
  plan: EntitlementPlan;
  expiresAt: number;
  startsAt: number;
}

export interface IapReceiptVerifier {
  verifyReceipt(input: {
    provider: 'apple_iap' | 'google_play';
    productId: string;
    receiptToken: string;
  }): Promise<VerifiedIapReceipt>;
}

const PRODUCT_TO_PLAN: Record<
  string,
  { plan: EntitlementPlan; durationMs: number }
> = {
  'com.cert608.cram14': { plan: 'cram14', durationMs: CRAM14_DURATION_MS },
  'com.cert608.pass90': { plan: 'pass90', durationMs: PASS90_DURATION_MS },
};

/**
 * Production App Store Server API & Google Play Developer API verifier.
 * Fails closed with 503 iap_not_configured until store credentials are set.
 */
export const defaultIapReceiptVerifier: IapReceiptVerifier = {
  async verifyReceipt(input) {
    if (input.provider === 'apple_iap') {
      const hasAppleCreds = Boolean(
        process.env.APPLE_IAP_KEY_ID?.trim() &&
          process.env.APPLE_IAP_ISSUER_ID?.trim() &&
          process.env.APPLE_IAP_PRIVATE_KEY?.trim(),
      );
      if (!hasAppleCreds) {
        throw new AppError(
          503,
          'iap_not_configured',
          'Apple App Store Server API credentials are not configured yet.',
        );
      }
    }

    if (input.provider === 'google_play') {
      const hasGoogleCreds = Boolean(
        process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim(),
      );
      if (!hasGoogleCreds) {
        throw new AppError(
          503,
          'iap_not_configured',
          'Google Play Developer API credentials are not configured yet.',
        );
      }
    }

    const mapped = PRODUCT_TO_PLAN[input.productId];
    if (!mapped) {
      throw new AppError(400, 'invalid_product_id', 'Unknown IAP product ID.');
    }

    throw new AppError(
      503,
      'iap_not_configured',
      'Live App Store / Play Store receipt verification requires store deployment.',
    );
  },
};

export async function verifyAndProvisionIapPurchase(params: {
  userId: string;
  email: string;
  provider: 'apple_iap' | 'google_play';
  productId: string;
  receiptToken: string;
  verifier?: IapReceiptVerifier;
  store?: BackendStore;
}): Promise<Entitlement> {
  const verifier = params.verifier ?? defaultIapReceiptVerifier;
  const store = params.store ?? getBackendStore();

  const verified = await verifier.verifyReceipt({
    provider: params.provider,
    productId: params.productId,
    receiptToken: params.receiptToken,
  });

  const saved = await store.upsertEntitlement({
    userId: params.userId,
    email: params.email,
    plan: verified.plan,
    provider: verified.provider,
    externalId: verified.externalTransactionId,
    startsAt: verified.startsAt,
    expiresAt: verified.expiresAt,
  });

  if (saved.revokedAt !== null) {
    throw new AppError(
      403,
      'entitlement_revoked',
      'This purchase has been refunded or revoked.',
    );
  }

  return {
    isPro: true,
    plan: saved.plan,
    expiresAt: saved.expiresAt,
    provider: saved.provider,
  };
}
