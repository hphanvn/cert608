'use client';

import { X } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { PricingContent } from '@/components/PricingContent';

export function PaywallModal() {
  const { paywallOpen, closePaywall } = useApp();

  if (!paywallOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-5 shadow-2xl sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="paywall-modal-title"
              className="text-xl font-bold text-[var(--ink-primary)]"
            >
              Upgrade to Cert608 Pro
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Unlock unlimited 25-Q Section &amp; 100-Q Universal Mocks, the full question bank, Mistakes Deck mastery, and A2L / 2026 filters.
            </p>
          </div>
          <button
            type="button"
            onClick={closePaywall}
            aria-label="Close upgrade modal"
            className="tactile-press flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <PricingContent compact onNavigate={closePaywall} />
      </div>
    </div>
  );
}
