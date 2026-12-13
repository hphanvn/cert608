import type { Entitlement } from '@/types/exam';

export type PaidPlanId = 'cram14' | 'pass90' | 'team15';

export interface BillingProvider {
  readonly kind: 'web-stripe' | 'native-iap';
  startCheckout(
    plan: PaidPlanId,
    options?: {
      teamName?: string;
      ref?: string;
      returnPath?: '/pricing' | '/schools';
    },
  ): Promise<{ checkoutUrl: string }>;
  verifySession(sessionId: string): Promise<Entitlement>;
  getEntitlement(): Promise<Entitlement>;
  openPortal(): Promise<{ portalUrl: string }>;
  requestRestore(email: string): Promise<{ challengeToken: string }>;
  verifyRestore(params: {
    email: string;
    code: string;
    challengeToken: string;
  }): Promise<Entitlement>;
}
