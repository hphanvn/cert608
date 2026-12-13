import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DrillsWorkspaceClient } from '@/components/DrillsWorkspaceClient';
import { JsonLd } from '@/components/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HVAC 608 Tools: Table 1 Vacuum Drill, P-T Gauge & Van Audio',
  description:
    'Interactive EPA 608 training tools: Table 1 evacuation speed drill, live P-T saturation gauge (R-454B, R-32, R-410A, R-22), 2027 rule myths, and hands-free Van Audio Cram.',
  path: '/drills',
  keywords: [
    'EPA 608 Table 1 drill',
    'HVAC PT chart calculator',
    'R-454B pressure temperature tool',
    'EPA 608 audio study',
  ],
});

export default function DrillsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'HVAC Tools', path: '/drills' },
        ])}
      />
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
            Loading...
          </div>
        }
      >
        <DrillsWorkspaceClient />
      </Suspense>
    </>
  );
}
