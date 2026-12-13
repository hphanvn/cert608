import { CheckoutSuccessClient } from '@/components/CheckoutSuccessClient';

export const dynamic = 'force-dynamic';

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
