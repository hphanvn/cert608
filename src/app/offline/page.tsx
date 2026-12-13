import type { Metadata } from 'next';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Offline Mode',
  description: 'Offline study fallback page for Cert608.',
  path: '/offline',
  noIndex: true,
  noFollow: true,
});

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6 text-center sm:p-8">
      <WifiOff
        className="mx-auto h-10 w-10 text-[var(--warning)]"
        aria-hidden="true"
      />
      <h1 className="mt-3 text-xl font-bold text-[var(--ink-primary)]">
        You Are Offline
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        Cached study sets, the 20-Q quiz, and your HVAC Cheat Sheet still work offline.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
        >
          Go Home
        </Link>
        <Link
          href="/reference"
          className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
        >
          Cheat Sheet
        </Link>
      </div>
    </div>
  );
}
