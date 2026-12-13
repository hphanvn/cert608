'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Gauge,
  Globe,
  Home,
  Moon,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AccountModal } from '@/components/AccountModal';
import { useApp } from '@/components/AppProvider';
import { PaywallModal } from '@/components/PaywallModal';
import { RestoreModal } from '@/components/RestoreModal';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { getMessages } from '@/lib/i18n/messages';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {
    hydrated,
    locale,
    setLocale,
    entitlement,
    theme,
    toggleTheme,
    openPaywall,
    openAccount,
    authUser,
    recoveredFromCorruption,
  } = useApp();

  const msg = getMessages(locale);

  const navItems = [
    { href: '/', label: msg.nav.home, icon: Home },
    { href: '/study', label: msg.nav.study, icon: BookOpen },
    { href: '/drills', label: msg.nav.drills, icon: Gauge },
    { href: '/exam', label: msg.nav.exam, icon: ClipboardCheck },
    { href: '/reference', label: msg.nav.reference, icon: FileText },
  ] as const;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas)] text-[var(--ink-primary)]">
      <ServiceWorkerRegistrar />

      <header className="chrome-surface sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--chrome-opaque)] print:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-4">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-bold tracking-tight text-[var(--ink-primary)] sm:gap-2 sm:text-base"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-ink)]">
              608
            </span>
            <span>Cert608</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover-surface hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}
              aria-label={locale === 'en' ? 'Cambiar a Español' : 'Switch to English'}
              className="tactile-press inline-flex min-h-[40px] min-w-[38px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] px-2 font-mono text-xs font-semibold text-[var(--ink-secondary)] hover-surface sm:px-2.5"
            >
              <Globe className="hidden h-3.5 w-3.5 sm:inline-block" aria-hidden="true" />
              <span>{msg.header.toggleLang}</span>
            </button>

            <button
              type="button"
              onClick={openAccount}
              aria-label={authUser ? 'Account settings' : 'Sign in'}
              className="tactile-press inline-flex min-h-[40px] min-w-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-2 text-xs font-semibold text-[var(--ink-primary)] hover-surface sm:min-w-[40px] sm:px-2.5"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {authUser ? msg.header.account : msg.header.signIn}
              </span>
            </button>

            {entitlement.isPro ? (
              <Link
                href="/pricing"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[var(--success-soft)] px-2.5 text-xs font-bold text-[var(--success)] sm:px-3"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{msg.header.pro}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={openPaywall}
                className="tactile-press inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[var(--accent)] px-2.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:px-3"
              >
                <span>{msg.header.upgrade}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="tactile-press flex h-10 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover-surface sm:w-10"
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-5 pb-28 sm:px-4 sm:py-6 md:pb-10">
        {children}
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface-soft)] pb-24 md:pb-8 print:hidden">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-5 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            © {new Date().getFullYear()}{' '}
            {process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim() || 'Cert608'} · Independent study tool — not affiliated with U.S. EPA or certifying organizations.
          </p>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-4 gap-y-2 font-medium">
            <Link href="/guides" className="hover:text-[var(--ink-primary)]">
              Study Guides
            </Link>
            <Link href="/pricing" className="hover:text-[var(--ink-primary)]">
              Pricing
            </Link>
            <Link href="/refer" className="hover:text-[var(--ink-primary)]">
              Refer &amp; Earn
            </Link>
            <Link href="/schools" className="hover:text-[var(--ink-primary)]">
              Schools &amp; Shops
            </Link>
            <Link href="/es" className="hover:text-[var(--ink-primary)]">
              Español
            </Link>
            <Link href="/team" className="hover:text-[var(--ink-primary)]">
              Teams
            </Link>
            <Link href="/reports" className="hover:text-[var(--ink-primary)]">
              Reports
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
      </footer>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="chrome-surface fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--chrome-opaque)] pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`tactile-press flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
                  active
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[var(--accent-soft)]' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <PaywallModal />
      <RestoreModal />
      <AccountModal />
    </div>
  );
}
