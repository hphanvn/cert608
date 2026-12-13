import type { Metadata } from 'next';
import { CheckoutSuccessClient } from '@/components/CheckoutSuccessClient';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Checkout Complete',
  description: 'Verifying your Cert608 pass.',
  path: '/checkout/success',
  noIndex: true,
  noFollow: true,
});

interface CheckoutSuccessPageProps {
  searchParams: Promise<{ session_id?: string | string[] }>;
}

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const raw = params.session_id;
  const sessionId = Array.isArray(raw) ? (raw[0] ?? null) : (raw ?? null);

  return <CheckoutSuccessClient sessionId={sessionId} />;
}
