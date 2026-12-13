'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Home,
  Layers,
  Moon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useApp } from '@/components/AppProvider';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { PaywallModal } from '@/components/PaywallModal';
import { RestoreModal } from '@/components/RestoreModal';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/study', label: 'Study', icon: BookOpen },
  { href: '/exam', label: 'Exam', icon: ClipboardCheck },
  { href: '/mistakes', label: 'Mistakes', icon: Layers },
  { href: '/reference', label: 'Reference', icon: FileText },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {
    hydrated,
    state,
    entitlement,
    theme,
    toggleTheme,
    openPaywall,
    dismissOnboarding,
    recoveredFromCorruption,
  } = useApp();

  const mistakesCount = Object.keys(state.mistakes).length;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas)] text-[var(--ink-primary)]">
      <ServiceWorkerRegistrar />

      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--chrome-opaque)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link
            href="/"
            className="flex min-h-[44px] items-center gap-2.5 text-base font-bold tracking-tight text-[var(--ink-primary)]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-ink)]">
              608
            </span>
            <span>Cert608</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover-surface hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span>{label}</span>
                  {href === '/mistakes' && mistakesCount > 0 && (
                    <span className="rounded-full bg-[var(--surface-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {mistakesCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {entitlement.isPro ? (
              <Link
                href="/pricing"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--success-soft)] px-2.5 text-xs font-semibold text-[var(--success)]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pro</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={openPaywall}
                className="tactile-press inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                <span>Upgrade</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="tactile-press flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover-surface"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {hydrated && recoveredFromCorruption && (
        <div
          role="status"
          className="border-b border-[var(--border-hairline)] bg-[var(--warning-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--warning)]"
        >
          Saved browser data was unreadable and reset to a clean state (backup preserved locally).
        </div>
      )}

      {hydrated && !state.onboardingDismissed && (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-soft)]">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-3 px-4 py-3 text-xs text-[var(--ink-secondary)]">
            <p className="leading-relaxed">
              <strong className="text-[var(--ink-primary)]">Independent Study Tool: </strong>
              Cert608 is an independent study tool. It is not affiliated with, endorsed by, or an official product of the U.S. Environmental Protection Agency (EPA) or any EPA-approved certifying organization.
            </p>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Dismiss independent study disclaimer banner"
              className="tactile-press flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover-surface"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 md:pb-10">
        {children}
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface-soft)] pb-24 md:pb-8">
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
          <DisclaimerBlock />
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
            <p>
              © {new Date().getFullYear()}{' '}
              {process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim() || 'Cert608'}
            </p>
            <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4">
              <Link href="/pricing" className="hover:text-[var(--ink-primary)]">
                Pricing
              </Link>
              <Link href="/reference" className="hover:text-[var(--ink-primary)]">
                Cheat Sheet
              </Link>
              <Link href="/sources" className="hover:text-[var(--ink-primary)]">
                Sources
              </Link>
              <Link href="/privacy" className="hover:text-[var(--ink-primary)]">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-[var(--ink-primary)]">
                Terms
              </Link>
            </nav>
          </div>
        </div>
      </footer>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--chrome-opaque)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium ${
                  active
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
                {href === '/mistakes' && mistakesCount > 0 && (
                  <span className="absolute right-2.5 top-1.5 rounded-full bg-[var(--accent)] px-1.5 text-[10px] font-bold text-[var(--accent-ink)] tabular-nums">
                    {mistakesCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      <PaywallModal />
      <RestoreModal />
    </div>
  );
}
