import { z } from 'zod';
import {
  checkRateLimit,
  getClientIp,
  isUpstashConfigured,
} from '@/lib/billing/rateLimit';
import { AppError } from '@/server/http/errors';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import {
  requireRequestAuth,
  resolveRequestAuth,
} from '@/server/services/authService';
import { createVerifiableReadinessReport } from '@/server/services/reportService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateReportSchema = z.object({
  candidateName: z.string().trim().min(1).max(80),
  deviceState: z.unknown().optional(),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function GET(req: Request) {
  return withApiHandler(req, async () => {
    const store = getBackendStore();
    const auth = await requireRequestAuth(req, store);
    const reports = await store.listReadinessReportsForUser(auth.user.id);
    return jsonOk({ reports }, req);
  });
}

export async function POST(req: Request) {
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
      key: `reports:create:ip:${ip}`,
      limit: 20,
      windowSeconds: 3600,
    });
    if (!limit.allowed) {
      throw new AppError(429, 'rate_limited', 'Too many report requests.');
    }

    const store = getBackendStore();
    const auth = await resolveRequestAuth(req, store);
    const body = await parseJsonBody(req, CreateReportSchema);

    const report = await createVerifiableReadinessReport({
      candidateName: body.candidateName,
      userId: auth?.user.id ?? null,
      deviceState: body.deviceState,
      store,
    });

    return jsonOk({ report }, req, 201);
  });
}
