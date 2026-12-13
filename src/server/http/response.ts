import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AppError, isAppError } from '@/server/http/errors';

export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin')?.trim();
  if (!origin) return {};

  const allowedRaw = process.env.ALLOWED_MOBILE_ORIGINS?.trim() ?? '';
  const allowed = allowedRaw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => Boolean(s) && s !== '*');

  if (allowed.length === 0) return {};
  if (!allowed.includes(origin)) return {};

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
    Vary: 'Origin',
  };
}

export function jsonOk<T>(
  data: T,
  req?: Request,
  status: number = 200,
): NextResponse {
  const headers: Record<string, string> = {
    'Cache-Control': 'private, no-store',
    ...(req ? getCorsHeaders(req) : {}),
  };
  return NextResponse.json(data, { status, headers });
}

export function jsonError(
  err: unknown,
  req?: Request,
): NextResponse {
  const headers: Record<string, string> = {
    'Cache-Control': 'private, no-store',
    ...(req ? getCorsHeaders(req) : {}),
  };

  if (isAppError(err)) {
    return NextResponse.json(
      { error: err.code, message: err.message },
      { status: err.status, headers },
    );
  }

  console.error('[Cert608 API Error]', err);
  return NextResponse.json(
    { error: 'internal_error', message: 'An unexpected server error occurred.' },
    { status: 500, headers },
  );
}

export async function parseJsonBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T,
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new AppError(400, 'invalid_json', 'Request body must be valid JSON.');
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AppError(
      400,
      'invalid_request',
      firstIssue?.message ?? 'Invalid request payload.',
    );
  }

  return parsed.data;
}

export function optionsPreflight(req: Request): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}

export async function withApiHandler(
  req: Request,
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (err) {
    return jsonError(err, req);
  }
}
