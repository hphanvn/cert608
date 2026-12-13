import { sanitizeRefCode } from '@/lib/billing/checkoutParams';
import type { BillingProvider, PaidPlanId } from '@/lib/billing/provider';
import { loadStoredAttributionRef } from '@/lib/referrals';
import type { Entitlement } from '@/types/exam';

async function readJsonError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string; message?: string };
    return data.message || data.error || fallback;
  } catch {
    return fallback;
  }
}

export class WebStripeBillingProvider implements BillingProvider {
  readonly kind = 'web-stripe' as const;

  async startCheckout(
    plan: PaidPlanId,
    options?: {
      teamName?: string;
      ref?: string;
      returnPath?: '/pricing' | '/schools';
    },
  ): Promise<{ checkoutUrl: string }> {
    let storedRef: string | undefined;
    if (!options?.ref && typeof window !== 'undefined') {
      storedRef = loadStoredAttributionRef() ?? undefined;
    }
    const resolvedRef = sanitizeRefCode(options?.ref) ?? storedRef;

    const res = await fetch('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan,
        teamName: options?.teamName,
        ...(resolvedRef ? { ref: resolvedRef } : {}),
        ...(options?.returnPath ? { returnPath: options.returnPath } : {}),
      }),
    });
    if (!res.ok) {
      throw new Error(await readJsonError(res, 'Could not start checkout.'));
    }
    return (await res.json()) as { checkoutUrl: string };
  }

  async verifySession(
    sessionId: string,
  ): Promise<Entitlement & { referralCode?: string }> {
    const res = await fetch('/api/billing/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    if (!res.ok) {
      throw new Error(await readJsonError(res, 'Could not verify purchase.'));
    }
    return (await res.json()) as Entitlement & { referralCode?: string };
  }

  async getEntitlement(): Promise<Entitlement> {
    const res = await fetch('/api/billing/entitlement', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { isPro: false };
    }
    return (await res.json()) as Entitlement;
  }

  async openPortal(): Promise<{ portalUrl: string }> {
    const res = await fetch('/api/billing/portal', {
      method: 'POST',
    });
    if (!res.ok) {
      throw new Error(
        await readJsonError(res, 'Could not open subscription management.'),
      );
    }
    return (await res.json()) as { portalUrl: string };
  }

  async requestRestore(email: string): Promise<{ challengeToken: string }> {
    const res = await fetch('/api/billing/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'request', email }),
    });
    if (!res.ok) {
      throw new Error(
        await readJsonError(res, 'Unable to send verification code.'),
      );
    }
    return (await res.json()) as { challengeToken: string };
  }

  async verifyRestore(params: {
    email: string;
    code: string;
    challengeToken: string;
  }): Promise<Entitlement> {
    const res = await fetch('/api/billing/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', ...params }),
    });
    if (!res.ok) {
      throw new Error(await readJsonError(res, 'Verification failed.'));
    }
    return (await res.json()) as Entitlement;
  }
}

export const webStripeBillingProvider = new WebStripeBillingProvider();
