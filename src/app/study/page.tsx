import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JsonLd } from '@/components/JsonLd';
import { StudyWorkspaceClient } from '@/components/StudyWorkspaceClient';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'EPA 608 Practice Questions by Section (2027)',
  description:
    'Study EPA 608 Core, Type I, Type II, Type III, and 2027 A2L/A3 practice questions in English and Spanish with instant rationales and eCFR citations.',
  path: '/study',
  keywords: [
    'EPA 608 practice questions',
    'EPA 608 Core Type I II III study',
    'EPA 608 bilingual practice',
  ],
});

export default function StudyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Practice', path: '/study' },
        ])}
      />
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
            Loading...
          </div>
        }
      >
        <StudyWorkspaceClient />
      </Suspense>
    </>
  );
}
