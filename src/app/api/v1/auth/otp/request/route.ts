import { after } from 'next/server';
import { z } from 'zod';
import {
  jsonOk,
  optionsPreflight,
  parseJsonBody,
  withApiHandler,
} from '@/server/http/response';
import { requestAccountOtp } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OtpRequestSchema = z.object({
  email: z.string().trim().email(),
  purpose: z.enum(['login', 'restore']).optional().default('login'),
});

export async function OPTIONS(req: Request) {
  return optionsPreflight(req);
}

export async function POST(req: Request) {
  return withApiHandler(req, async () => {
    const body = await parseJsonBody(req, OtpRequestSchema);
    const result = await requestAccountOtp({
      email: body.email,
      purpose: body.purpose,
      req,
      scheduleEmail: (fn) => after(fn),
    });

    return jsonOk(result, req);
  });
}
