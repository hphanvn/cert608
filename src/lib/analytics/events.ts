import { z } from 'zod';

export const CLIENT_FUNNEL_EVENTS = [
  'diagnostic_started',
  'diagnostic_completed',
  'paywall_opened',
  'pricing_viewed',
  'score_shared',
  'referral_link_copied',
] as const;

export const SERVER_FUNNEL_EVENTS = ['checkout_started'] as const;

export const ALL_FUNNEL_EVENTS = [
  ...CLIENT_FUNNEL_EVENTS,
  ...SERVER_FUNNEL_EVENTS,
] as const;

export type ClientFunnelEvent = (typeof CLIENT_FUNNEL_EVENTS)[number];
export type ServerFunnelEvent = (typeof SERVER_FUNNEL_EVENTS)[number];
export type FunnelEventName = (typeof ALL_FUNNEL_EVENTS)[number];

export const ClientFunnelEventSchema = z.object({
  event: z.enum(CLIENT_FUNNEL_EVENTS),
});

export function utcDayString(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function trackFunnelEvent(event: ClientFunnelEvent): void {
  if (typeof window === 'undefined') return;

  try {
    const payload = JSON.stringify({ event });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/v1/events', blob);
      if (queued) return;
    }

    void fetch('/api/v1/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt user flows
  }
}
