import type { BillingProvider, PaidPlanId } from '@/lib/billing/provider';
import type { Entitlement } from '@/types/exam';

/**
 * Native App Store / Google Play IAP adapter.
 * Connects to POST /api/v1/billing/iap/verify using Bearer token auth when wrapped in Capacitor.
 */
export class NativeIapBillingProvider implements BillingProvider {
  readonly kind = 'native-iap' as const;

  async startCheckout(plan: PaidPlanId): Promise<{ checkoutUrl: string }> {
    throw new Error(
      `Native IAP purchase flow for "${plan}" must be initiated via StoreKit / Google Play Billing.`,
    );
  }

  async verifySession(): Promise<Entitlement> {
    throw new Error(
      'Use POST /api/v1/billing/iap/verify for native receipt verification.',
    );
  }

  async getEntitlement(): Promise<Entitlement> {
    const res = await fetch('/api/billing/entitlement', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { isPro: false };
    return (await res.json()) as Entitlement;
  }

  async openPortal(): Promise<{ portalUrl: string }> {
    throw new Error(
      'Native purchases are managed in Apple Account Settings or Google Play.',
    );
  }

  async requestRestore(): Promise<{ challengeToken: string }> {
    throw new Error('Native IAP restore queries store receipts directly.');
  }

  async verifyRestore(): Promise<Entitlement> {
    throw new Error(
      'Native IAP restore verification uses /api/v1/billing/iap/verify.',
    );
  }
}
