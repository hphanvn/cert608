# Cert608: EPA 608 Exam Prep

Independent mobile-first PWA and mock exam simulator for the U.S. EPA Section 608 Technician Certification Exam (updated for 2026–2027 regulations, A2L/A3 refrigerants, and optional field-scope AIM Act coverage).

See [`docs/APP_SPEC.md`](docs/APP_SPEC.md) for the complete architecture, regulatory truth table, and batch generation runbook.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional local dev simulation (no Stripe keys needed for `npm run build` or free tier):
   Create `.env.local` using `.env.example`:
   ```env
   ENTITLEMENT_SIGNING_SECRET=<output of `openssl rand -hex 32`>
   NEXT_PUBLIC_ENABLE_DEMO_UNLOCK=true
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

---

## Five Verification Gates

All five commands must exit with code `0` before any deployment:

```bash
npm run validate:questions -- --strict
npm run lint
npm test
npm run typecheck
npm run build
```

---

## Stripe Test-Mode & One-Time Passes

1. Create three Stripe Products & Prices in Test Mode (all **one-time**):
   - **14-Day Cram Pass**: `$12.99` **one-time** price → copy Price ID to `STRIPE_PRICE_CRAM14`
   - **90-Day Exam Pass**: `$24.99` **one-time** price → copy Price ID to `STRIPE_PRICE_90DAY`
   - **Shop / School Team Pass (15 seats)**: `$199` **one-time** price → copy Price ID to `STRIPE_PRICE_TEAM15`
2. Add a Webhook endpoint pointing to `https://<your-domain>/api/billing/webhook` listening to:
   - `checkout.session.completed`
   - `charge.refunded`
   - `customer.subscription.deleted` (for grandfathered legacy weekly subscriptions)
   Copy the signing secret to `STRIPE_WEBHOOK_SECRET`.

---

## PostgreSQL & Drizzle Migrations (Production Required)

Set `DATABASE_URL` (e.g. Neon, Supabase, or RDS PostgreSQL) and run:

```bash
npm run db:migrate
```

In local development (`NODE_ENV !== 'production'`), if `DATABASE_URL` is omitted, the backend automatically uses a dev-only JSON-backed adapter in `.data/cert608-dev-db.json`. In production (`NODE_ENV === 'production'`), `/api/v1/*` routes fail closed with HTTP `503` if `DATABASE_URL` is missing.

For future iOS App Store / Google Play builds (Capacitor), configure `ALLOWED_MOBILE_ORIGINS`, `APPLE_IAP_*` / `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, and `IAP_WEBHOOK_SHARED_SECRET`. Native clients authenticate using `Authorization: Bearer <sessionToken>` from `/api/v1/auth/otp/verify`.

---

## Restore Purchase Rate Limiting (Production Required)

`/api/billing/restore` uses stateless HMAC challenge tokens with Resend (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`). In production (`NODE_ENV === 'production'`), Upstash Redis REST rate limiting is **required** (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`):
- `action: 'request'`: max 3 requests/email/hour and 20 requests/IP/hour
- `action: 'verify'`: max 5 code attempts per `nonce`

If Upstash credentials are missing in production, `/api/billing/restore` fails closed with HTTP `503`. You may also layer a hosting-platform WAF/rate-limit rule in front of `/api/billing/restore`.

---

## Analytics & Daily Email Digest

- **Vercel Web Analytics:** Enable Web Analytics in your Vercel project dashboard (the `<Analytics />` component is already mounted in `src/app/layout.tsx`).
- **Daily Interest & Sales Digest (`vercel.json`):** Runs `/api/v1/cron/daily-report` daily at `14:00 UTC` via Vercel Cron and emails a summary using Resend, including a 1-click unsubscribe/resubscribe link.
  1. Set `DAILY_REPORT_EMAIL` (your email) and `CRON_SECRET` (random secret, automatically sent by Vercel Cron as `Authorization: Bearer <CRON_SECRET>`) in Vercel Environment Variables.
  2. Run `npm run db:migrate` against your production `DATABASE_URL` so `funnel_daily_metrics` and `admin_report_subscriptions` exist.
  3. Test manually anytime:
     ```bash
     curl -H "Authorization: Bearer $CRON_SECRET" "https://www.cert608.com/api/v1/cron/daily-report?force=1"
     ```

---

## Yearly Regulatory Re-Verification Checklist (Every January)

1. Check **40 CFR § 19.4, Table 1** on eCFR for annual civil monetary penalty inflation adjustments under CAA § 113 (`ALLOWED_PENALTY_AMOUNTS` in `src/data/regulatoryConstants.ts`).
2. Check **40 CFR Part 82, Subpart F** (`§§ 82.152`, `82.154`, `82.156`, `82.157`, `82.161`, `82.164`, Appendix D) and **40 CFR Part 84** (`§§ 84.106`, `84.108`, `84.54`) for any rule amendments.
3. Update `LAST_VERIFIED`, affected cheat-sheet values, affected questions + `lastVerifiedDate`, and re-run all five gates.
