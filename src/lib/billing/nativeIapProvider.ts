import type { BillingProvider, PaidPlanId } from '@/lib/billing/provider';
import type { Entitlement } from '@/types/exam';

/**
 * Typed stub for future Google Play Billing / StoreKit / RevenueCat / Capacitor wrappers.
 * Store builds must use this adapter rather than external web Stripe links unless store policy permits.
 */
export class NativeIapBillingProvider implements BillingProvider {
  readonly kind = 'native-iap' as const;

  async startCheckout(plan: PaidPlanId): Promise<{ checkoutUrl: string }> {
    throw new Error(
      `Native IAP purchase flow for "${plan}" is not yet configured in the web build.`,
    );
  }

  async verifySession(): Promise<Entitlement> {
    throw new Error('Native IAP receipt verification is only available in native builds.');
  }

  async getEntitlement(): Promise<Entitlement> {
    return { isPro: false };
  }

  async openPortal(): Promise<{ portalUrl: string }> {
    throw new Error('Manage native subscriptions directly in Google Play or Apple Account Settings.');
  }

  async requestRestore(): Promise<{ challengeToken: string }> {
    throw new Error('Native IAP restore queries store receipts directly.');
  }

  async verifyRestore(): Promise<Entitlement> {
    throw new Error('Native IAP restore verification is only available in native builds.');
  }
}
