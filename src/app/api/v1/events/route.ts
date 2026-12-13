import { NextResponse } from 'next/server';
import { ClientFunnelEventSchema, utcDayString } from '@/lib/analytics/events';
import { checkRateLimit, getClientIp } from '@/lib/billing/rateLimit';
import { getBackendStore } from '@/server/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_event' }, { status: 400 });
  }

  const parsed = ClientFunnelEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_event' }, { status: 400 });
  }

  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit({
      key: `rl:events:ip:${ip}`,
      limit: 120,
      windowSeconds: 3600,
    });
    if (rl.configured && !rl.allowed) {
      return new NextResponse(null, { status: 204 });
    }
  } catch (err) {
    console.warn('Events rate limit check failed:', err);
  }

  try {
    const nowMs = Date.now();
    await getBackendStore().incrementFunnelMetric(
      parsed.data.event,
      utcDayString(nowMs),
      nowMs,
    );
  } catch (err) {
    console.warn('Failed to record funnel event:', err);
  }

  return new NextResponse(null, { status: 204 });
}
