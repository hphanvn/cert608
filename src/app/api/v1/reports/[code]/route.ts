import {
  checkRateLimit,
  getClientIp,
  isUpstashConfigured,
} from '@/lib/billing/rateLimit';
import { AppError } from '@/server/http/errors';
import {
  jsonOk,
  optionsPreflight,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> },
) {
  return withApiHandler(req, async () => {
    if (process.env.NODE_ENV === 'production' && !isUpstashConfigured()) {
      throw new AppError(
        503,
        'reports_unavailable',
        'Rate limiting is required in production.',
      );
    }

    const ip = getClientIp(req);
    const limit = await checkRateLimit({
      key: `reports:lookup:ip:${ip}`,
      limit: 60,
      windowSeconds: 3600,
    });
    if (!limit.allowed) {
      throw new AppError(429, 'rate_limited', 'Too many report lookups.');
    }

    const { code } = await context.params;
    const store = getBackendStore();
    const report = await store.getReadinessReportByCode(code);
    if (!report) {
      throw new AppError(404, 'report_not_found', 'Readiness report not found.');
    }

    return jsonOk({ report }, req);
  });
}
