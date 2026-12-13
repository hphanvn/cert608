import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Shop & School Team Dashboard',
  description: 'Redeem seat codes and manage team readiness on Cert608.',
  path: '/team',
  noIndex: true,
});

export default function TeamLayout({ children }: { children: ReactNode }) {
  return children;
}
