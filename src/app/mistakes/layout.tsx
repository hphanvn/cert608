import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Mistakes Deck',
  description: 'Personal missed-question review deck on Cert608.',
  path: '/mistakes',
  noIndex: true,
});

export default function MistakesLayout({ children }: { children: ReactNode }) {
  return children;
}
