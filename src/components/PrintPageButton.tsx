'use client';

import { Printer } from 'lucide-react';

export function PrintPageButton({ label = 'Print / Save PDF' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-xs font-bold text-[var(--ink-primary)] hover-surface print:hidden"
    >
      <Printer className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
