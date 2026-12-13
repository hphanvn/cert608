export interface RateLimitResult {
  allowed: boolean;
  configured: boolean;
  remaining?: number;
}

export function isUpstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
}

export async function checkRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!baseUrl || !token) {
    if (process.env.NODE_ENV === 'production') {
      return { allowed: false, configured: false };
    }
    return { allowed: true, configured: false };
  }

  const pipelineRes = await fetch(`${baseUrl}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', options.key],
      ['TTL', options.key],
    ]),
    cache: 'no-store',
  });

  if (!pipelineRes.ok) {
    throw new Error(`Upstash rate-limit request failed (${pipelineRes.status})`);
  }

  const results = (await pipelineRes.json()) as Array<{ result?: number }>;
  const count = Number(results[0]?.result ?? 1);
  const ttl = Number(results[1]?.result ?? -1);

  if (ttl < 0) {
    await fetch(`${baseUrl}/expire/${encodeURIComponent(options.key)}/${options.windowSeconds}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  }

  return {
    allowed: count <= options.limit,
    configured: true,
    remaining: Math.max(0, options.limit - count),
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}
