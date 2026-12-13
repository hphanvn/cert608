import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExamWorkspaceClient } from '@/components/ExamWorkspaceClient';
import { JsonLd } from '@/components/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Free EPA 608 Mock Exam & 20-Question Diagnostic',
  description:
    'Take a free 20-question EPA 608 diagnostic with no signup, or simulate the full 100-question Universal and 25-question section exams with 70% pass grading.',
  path: '/exam',
  keywords: [
    'free EPA 608 practice exam',
    'EPA 608 Universal mock test',
    'EPA 608 20 question diagnostic',
  ],
  hasColocatedOgImage: true,
});

export default function ExamPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Mock Exam', path: '/exam' },
        ])}
      />
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
            Loading...
          </div>
        }
      >
        <ExamWorkspaceClient />
      </Suspense>
    </>
  );
}
