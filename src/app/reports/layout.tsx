import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Practice Score Sheet',
  description: 'Generate a printable practice readiness score sheet.',
  path: '/reports',
  noIndex: true,
});

export default function ReportsLayout({ children }: { children: ReactNode }) {
  return children;
}
