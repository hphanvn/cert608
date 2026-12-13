# Cert608 — App Spec, Master Prompts & Build Runbook (v2.1 — Reviewed & Verified)

| Field | Value |
|---|---|
| Brand name | `Cert608` |
| Store / SEO title | `Cert608: EPA 608 Exam Prep` (26/30 chars) |
| Target domain | `cert608.com` |
| Regulatory baseline | 40 CFR Part 82 Subpart F (Clean Air Act § 608), 40 CFR Part 84 Subpart C (AIM Act ER&R), 40 CFR § 19.4 (penalties), 49 CFR § 180.209 (cylinder requalification) |
| Regulatory facts last verified | **2026-12-12** (re-checked § 82.152 verbatim on **2026-12-13**) — eCFR Title 40 "up to date as of 12/04/2026", plus Federal Register of Dec 9, 2026 (TRU leak-repair exemption) |
| Exam-bank context | EPA's revised Section 608 question bank is reported to be the only bank used for exams on/after **Jan 1, 2027** (adds A2L/A3 general knowledge; same 4 sections; reportedly no AIM Act content). Reported by ACHR News / certifying orgs; not yet posted on EPA's pages as of the verification date. |
| Spec status | v2.1 — supersedes the v1 "Final Verified" prompt after two verification passes. See [Appendix A](#appendix-a--review--verification-log) for every flaw found and how it was fixed. |

> **How to use this document:** Run the prompts in order. Each prompt is inside a 4-backtick fence so you can copy it as one block. Do not edit numbers in the prompts unless you re-verify them against eCFR first.

---

## Execution Runbook (follow in exact order)

1. **Start with an empty repo** (this repo). Let the coding agent scaffold Next.js (App Router) + TypeScript + Tailwind CSS.
2. **Run Prompt 1.** It builds the whole app, 40 checked seed questions (10 per section), unit tests, and the automated question validator.
3. **Check locally before you generate more questions:**
   - Run all **five gates**: `npm run validate:questions`, `npm run lint`, `npm test`, `npm run typecheck`, `npm run build`. Every one must exit with code `0`.
   - Create `.env.local` with BOTH `NEXT_PUBLIC_ENABLE_DEMO_UNLOCK=true` AND `ENTITLEMENT_SIGNING_SECRET=<output of openssl rand -hex 32>` (dev only; without the signing secret, `/api/dev/unlock` and `/api/questions/pro` return `503`), then run `npm run dev`.
   - On a phone-size viewport (375 px and 360 px), walk through: Free 20-Q Diagnostic → Results → Readiness on Home → Mistakes count → verify `GET /api/questions/pro` returns `401` before Dev Mode Pro Unlock and `200` after (and that Pro views like Mock Exam and Mistakes Deck unlock) → `/reference`, `/sources`, `/privacy`, `/terms`.
4. **Run Prompt 2** in batches of 50 questions per run, per section (`core`, `type1`, `type2`, `type3`). Run it **3 times per section**. That gives 10 seed + 150 = **160 per section, 640 total**. Do not start the next batch until `npm run validate:questions` and `npm test` both exit `0`.
5. **Get a human expert to check the questions.** Before launch, a certified HVAC instructor or Universal-certified technician should spot-check at least 10% of each section (at least 16 per section), plus every question tagged `"tricky"`. The validator catches format and known-outdated-fact errors. It cannot catch every wrong answer.
6. **Run Prompt 3** once all 640 questions exist. It is the final production, security, PWA, and compliance audit.
7. **Every January (and whenever EPA publishes a rule):** re-check `src/data/regulatoryConstants.ts` against eCFR (penalty amounts are adjusted for inflation every year), update `lastVerifiedDate` on the questions you changed, and re-run the five gates.

---

## PROMPT 1 — Build the Complete Production App (`Cert608`)

````markdown
# MASTER PROMPT: Build "Cert608" — EPA Section 608 Exam Prep Web App / PWA (Production-Grade)

You are a Principal Full-Stack Engineer and Product Architect. Build a complete, production-ready, mobile-first Web App / PWA named **Cert608** (SEO/Store title: **"Cert608: EPA 608 Exam Prep"**) for HVAC students and technicians preparing for the U.S. EPA Section 608 Technician Certification exam, including the revised question bank used from January 1, 2027 (A2L/A3 refrigerant knowledge added).

Hard requirements for your output:
- `npm run build` succeeds with ZERO environment variables set.
- `npm run validate:questions`, `npm run lint`, `npm test`, `npm run typecheck`, `npm run build` all exit with code 0.
- `npm run dev` works end-to-end with zero dead links and zero 404 assets.

---

## 1. NON-NEGOTIABLE LEGAL, COPYRIGHT & STORE COMPLIANCE

1. **No government affiliation.** Never use the EPA logo, federal seals, or claims like "Official EPA App", "Official Exam Bank", "EPA-approved", or "Guaranteed Pass". The app does not administer certification tests and does not issue cards.
2. **Mandatory disclaimer + live .gov source links** (follows Google Play's Misrepresentation policy for apps that present government information; keep the same disclosures for any Apple build):
   - Show this exact disclaimer on: Home footer, first-visit onboarding banner, Paywall modal footer, `/pricing`, and `/sources`:
     > Cert608 is an independent study tool. It is not affiliated with, endorsed by, or an official product of the U.S. Environmental Protection Agency (EPA) or any EPA-approved certifying organization.
   - Working external links (`target="_blank" rel="noopener noreferrer"`) on `/sources` and the Home footer to:
     - EPA Section 608: https://www.epa.gov/section608
     - EPA Section 608 Technician Certification Requirements: https://www.epa.gov/section608/section-608-technician-certification-requirements
     - eCFR 40 CFR Part 82, Subpart F: https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F
     - eCFR 40 CFR § 84.106 (AIM Act HFC leak repair): https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106
   - `/sources` also says: practice questions are original and are NOT taken from EPA's confidential test bank; regulations change; users should confirm details with their certifying organization.
3. **100% original content.** Every question, option, rationale, and explanation must be written from scratch from public U.S. federal regulations and standard HVAC/R physics and service practice. Never copy or closely paraphrase questions from ESCO Institute, Mainstream Engineering, SkillCat, RSES, or any commercial or leaked test bank.
4. **Real static legal pages (no `#` links, no placeholders).** Build complete pages at `/privacy`, `/terms`, `/sources`:
   - `/privacy`: study progress is stored only on the device (`localStorage` / IndexedDB); one strictly-necessary `HttpOnly` cookie (`cert608_entitlement`) stores signed purchase status; Stripe processes payments; Resend sends restore-purchase codes (email address only); hosting provider keeps standard request logs; no ads, no analytics, no sale of data; how to delete data (clear site data / "Reset progress" button); contact email.
   - `/terms`: study aid only, no guarantee of passing, not legal or compliance advice; plan descriptions; auto-renewal and cancellation terms; refund policy (Section 4.6); governing contact info.
   - Legal entity name and contact email come from `NEXT_PUBLIC_LEGAL_ENTITY_NAME` (default `Cert608`) and `NEXT_PUBLIC_SUPPORT_EMAIL` (default `support@cert608.com`). The defaults must render as real text, never as `[Insert ...]`.
5. **Subscription transparency.** On `/pricing` and the Paywall modal, show both plans side by side:
   - **90-Day Exam Pass — $24.99 one-time.** "No auto-renewal. Full Pro access for 90 days from purchase."
   - **Weekly Cram Pass — $9.99/week.** "Renews automatically every week at $9.99 until you cancel. Cancel anytime from Manage Subscription; you keep access until the end of the week you paid for."
   - Directly above the Weekly checkout button, show the auto-renewal terms in plain text (price, renewal interval, how to cancel). Clicking the button counts as consent; do not hide terms behind a link.
6. **Native store builds (future).** If the PWA is ever wrapped for Google Play or the App Store, digital purchases must go through `NativeIapBillingProvider`. Do not show Stripe checkout in a native build unless that store's current policy allows external purchase links in that region.

---

## 2. TECH STACK, PWA & ARCHITECTURE

- **Framework:** latest stable Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + Vitest + `tsx` + `zod` + `idb-keyval` + `server-only` (and `sharp` as a devDependency for icon generation). ESLint flat config (`eslint.config.mjs`) using `eslint-config-next`.
- **Required `package.json` scripts:**
  - `"dev": "next dev"`
  - `"build": "next build"`
  - `"lint": "eslint ."`
  - `"typecheck": "tsc --noEmit"`
  - `"test": "vitest run"`
  - `"validate:questions": "tsx scripts/validate-questions.ts"`
  - `"icons": "tsx scripts/generate-icons.ts"` (one-time icon generation with `sharp`; commit the generated PNGs)
- Configure the `@/*` → `src/*` path alias in `tsconfig.json` AND `vitest.config.ts` so tests and `tsx` scripts resolve it.
- Every route handler that uses Stripe or Node `crypto` declares `export const runtime = 'nodejs'` and `export const dynamic = 'force-dynamic'`.

### 2.1 Mobile-First PWA (zero 404 assets)
- `public/manifest.json`: `name: "Cert608: EPA 608 Exam Prep"`, `short_name: "Cert608"`, `display: "standalone"`, `start_url: "/"`, `scope: "/"`, `theme_color`, `background_color`, icons: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (`"purpose": "maskable"`).
- Icons: author `public/icons/icon.svg` by hand, then generate `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, and `apple-touch-icon.png` (180×180) with `scripts/generate-icons.ts`. Reference them in `manifest.json` and in `src/app/layout.tsx` `metadata` (`manifest: '/manifest.json'`, `icons`). Every referenced path must exist.
- `src/app/layout.tsx` exports `viewport` with `viewportFit: 'cover'` (needed for `env(safe-area-inset-*)` to work on iOS) and `themeColor` for light/dark.
- **Service worker** `public/sw.js`, registered by a client component **only when `process.env.NODE_ENV === 'production'`** (prevents stale-cache bugs during `next dev`):
  - Versioned cache name (`const CACHE_VERSION = 'cert608-v1'`); delete old caches on `activate`; precache on `install`: `/`, `/study`, `/exam`, `/reference`, `/offline`, `/data/free-bank.json`, `/manifest.json`, icons, AND parse each precached HTML response for `/_next/static/...` script/stylesheet asset URLs and cache those hashed chunks during `install` (so `/reference`, `/study`, and `/exam` work offline after a single online visit to `/`).
  - **Bypass completely (do not call `respondWith`)**: non-GET requests, cross-origin requests, `/api/*`, `/checkout/*`, and React Server Component requests (header `RSC: 1` or `_rsc` query param).
  - `/_next/static/*`, `/icons/*`, fonts → cache-first.
  - Page navigations → network-first, fall back to cached page, then to `/offline`.
  - `/data/free-bank.json` → stale-while-revalidate.
  - Offline banner: a client component listens to `online`/`offline` events and shows "Offline mode — progress is saved on this device" when `navigator.onLine === false`.
- Mobile ergonomics: bottom navigation bar with `pb-[env(safe-area-inset-bottom)]`; touch targets at least 44×44 px; no horizontal scrolling at 360 px width; light and dark mode; WCAG 2.1 AA contrast; full keyboard support; answer feedback announced with `aria-live="polite"`.

### 2.2 Canonical Data Schema (`src/types/exam.ts`)
Use option-level objects (never parallel arrays that can get out of sync when shuffled):

```ts
export type ExamSection = 'core' | 'type1' | 'type2' | 'type3';
export type OptionId = 'A' | 'B' | 'C' | 'D';

export interface QuestionOption {
  id: OptionId;
  text: string;
  rationale: string; // Why THIS option is right or wrong. Must never mention a letter ("Option B...") because display order is shuffled.
}

export interface Question {
  id: string;                 // "core-001", "type1-001", "type2-001", "type3-001" (3-digit, zero-padded)
  section: ExamSection;       // must match the id prefix and the file it lives in
  topic: string;              // e.g. "Recovery requirements", "A2L safety"
  difficulty: 'foundational' | 'exam' | 'tricky';
  examScope: 'exam' | 'field';// 'exam' = Section 608 exam content; 'field' = current rules beyond the exam (AIM Act Part 84, Technology Transitions)
  isA2LOrNewRule: boolean;    // true for A2L/A3 content or rules effective 2025 or later
  isFreePreview: boolean;     // exactly ids 001–010 in each section are true; all others false
  stem: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption]; // stored in A,B,C,D order
  correctOptionId: OptionId;
  explanation: string;        // 2–3 sentence technician-friendly takeaway
  sourceCitation: string;     // e.g. "40 CFR § 82.156(b), Table 1"
  sourceUrl: string;          // host must be exactly www.ecfr.gov or www.epa.gov, https only, deep link to the section
  lastVerifiedDate: string;   // "YYYY-MM", e.g. "2026-12"
}
```

Also define in `src/types/exam.ts`: `AttemptRecord`, `MistakeItem`, `MistakesState`, `ActiveExamDraft`, `ExamResult`, `Entitlement`, `PersistedStateV1`.

Validate JSON at runtime with a single shared zod schema in `src/lib/questionSchema.ts`. The repository, the validator script, and the tests all import this same schema. (JSON imports are not type-checked as tuples, so never just cast them.)

### 2.3 Question Delivery & Paywall Enforcement (server-side, not client-only)
- Runtime Next.js code reads `src/data/questions/{core,type1,type2,type3}.json` ONLY through `src/lib/questionRepository.server.ts`, which starts with `import 'server-only'`. No client component may import these JSON files (otherwise the Pro bank ships in the public JS bundle and the paywall can be bypassed). Offline CLI scripts and tests (`scripts/validate-questions.ts` and `src/lib/__tests__/questions.test.ts`) read the JSON files directly via `node:fs` and validate with `src/lib/questionSchema.ts` (which has NO `server-only` import); if any Vitest test imports a `server-only` module, alias `server-only` to an empty stub in `vitest.config.ts`.
- **Free bank:** `src/app/data/free-bank.json/route.ts` (`export const dynamic = 'force-static'`) returns only `isFreePreview: true` questions. It is a static file that the service worker can cache for offline use.
- **Pro bank:** `GET /api/questions/pro` checks the verified signed entitlement cookie, rejects `plan === 'dev'` whenever `NODE_ENV === 'production'`, requires `Date.now() <= expiresAt` (not merely token `exp`, which includes the weekly renewal grace window), and returns all questions (or `401`). Response header: `Cache-Control: private, no-store`. The client stores the Pro bank in IndexedDB (`idb-keyval`, key `cert608_pro_bank_v1`) together with the entitlement `expiresAt`, so Pro users can study offline. The client deletes it when the entitlement expires or the entitlement check returns `isPro: false`.
- `src/lib/questionRepository.client.ts` gives the UI one place to load free questions, cached Pro questions, filters (section, A2L/new-rule, examScope), and access checks.

### 2.4 Folder Structure
- `src/types/exam.ts` — all strict types.
- `src/data/questions/` — `core.json`, `type1.json`, `type2.json`, `type3.json`.
- `src/data/regulatoryConstants.ts` — the single source of truth for every regulatory number used in the UI, reference page, and validator (pressure cutoffs, evacuation table, leak-rate thresholds, current penalty amounts, `LAST_VERIFIED = '2026-12-12'`). Questions must not contradict it.
- `src/data/referenceTables.ts` — cheat-sheet content built from `regulatoryConstants.ts`.
- `src/lib/questionSchema.ts`, `src/lib/questionRepository.server.ts`, `src/lib/questionRepository.client.ts`.
- `src/lib/examEngine.ts` — pure, unit-tested domain logic (Section 2.5). Every random function takes an injectable `rng: () => number` (default `Math.random`) so tests can be deterministic.
- `src/lib/storage.ts` — versioned `localStorage` key `cert608_state_v1`; schema-validated load with fallback to a fresh state on corrupt JSON (keep the corrupt string under `cert608_state_corrupt_backup` for one recovery attempt); migrations map; active exam draft auto-save (survives refresh); JSON backup export/import. Import is validated with zod and never contains or restores entitlement data.
- `src/lib/billing/` — `BillingProvider` interface; `WebStripeBillingProvider` (active, uses the API routes in Section 3); `NativeIapBillingProvider` (typed stub for future Google Play Billing / StoreKit / RevenueCat / Capacitor).
- `src/lib/auth/signing.ts` — HMAC-SHA256 sign/verify (Node `crypto`, `timingSafeEqual`) for typed tokens. Every token payload includes `typ` (`'ent'` or `'otp'`), `v: 1`, and `exp`. Verify checks equal buffer lengths before calling `timingSafeEqual` (so malformed signatures never throw `RangeError`) and rejects wrong `typ`, expired, or tampered tokens. This stops an OTP challenge token from being accepted as an entitlement cookie.
- `scripts/validate-questions.ts` — automated QA and regulatory linter (Section 5.2).
- `scripts/generate-icons.ts` — SVG → PNG icon generation.

### 2.5 Exam Engine Rules (`src/lib/examEngine.ts`)
1. **Shuffling.** Fisher-Yates shuffle of question order AND each question's `options[]`. **Display rule:** the UI labels rendered slots `A, B, C, D` by slot index (0..3). Grading and rationale display always use `option.id` compared with `question.correctOptionId`. Visual labels stay in order and explanations never get out of sync. Rationales and explanations never refer to letters.
2. **Exam draft persistence.** `ActiveExamDraft` stores: `sessionId`, `mode`, `sections`, ordered `questionIds`, `optionOrder: Record<questionId, OptionId[]>` (the shuffled order), `answers`, `flagged`, `startedAt` (epoch ms), `durationSec | null`, `currentIndex`. Reloading restores the SAME question and option order. If any saved question ID can no longer be loaded (for example, Pro expired), throw away the draft and show a notice.
3. **Grading (matches EPA's 70% rule).** Pass mark per section = `Math.ceil((count * 7) / 10)` (integer math). That is **18/25 (72%)** for a standard 25-question section, and 4/5 on a 5-question diagnostic section. A Universal mock passes only if Core AND Type I AND Type II AND Type III each meet their own pass mark. The results screen also lists which certification types the score would earn: Core must pass, plus each Type that passed (EPA lets technicians earn Type I, II, or III separately).
4. **Dynamic pool safety.** Mock exams aim for 25 questions per section (100 for Universal) drawn from `examScope: 'exam'` questions only. If a section has fewer than 25 available, use all of them (no duplicates, no crash), compute the pass mark from the actual count, and show the badge "Preview pool: N/25 questions".
5. **Timer.** Remaining seconds = `durationSec - floor((Date.now() - startedAt) / 1000)`, so it is immune to background-tab throttling. No pause. At 0 the exam auto-submits; unanswered questions count as wrong.
6. **Readiness score (deterministic).** Per section:
   - `recentAccuracy` = correct ÷ total over that section's last 25 attempts (0 if no attempts).
   - `uniqueAnswered` = number of distinct question IDs in that section the user has ever attempted.
   - `coverageTarget` = `Math.min(25, totalQuestionsInSectionInFullBank)`. Use the full bank size, not the user's accessible pool, so a free user who aces 10 free questions sees at most 40%, not a misleading 100%. If `coverageTarget` is 0, readiness is 0.
   - `readiness = Math.round(recentAccuracy * Math.min(1, uniqueAnswered / coverageTarget) * 100)`.
   - Universal readiness = the minimum of the four section scores; the UI names the weakest section as the bottleneck. Label it "Readiness estimate — not a pass prediction."
   - The free bank endpoint also returns `bankCounts: Record<ExamSection, number>` (full-bank totals) so the client can compute `coverageTarget` without the Pro bank.
7. **Sessions.** A new `sessionId` (`crypto.randomUUID()`) is created each time the user starts a study set, an exam, or a mistakes review. Resuming a saved exam draft keeps its `sessionId`. Only the FIRST answer to a question within a session counts.
8. **Mistakes Deck (deterministic, 2-session mastery).** `MistakeItem = { questionId, wrongCount, consecutiveCorrectSessions, lastWrongSessionId: string | null, lastCorrectSessionId: string | null, updatedAt }`.
   - Wrong answer: add the item if missing; `wrongCount += 1`; `consecutiveCorrectSessions = 0`; `lastWrongSessionId = sessionId`; `lastCorrectSessionId = null`.
   - Correct answer on a question not in the deck: nothing happens.
   - Correct answer when `sessionId === lastWrongSessionId` or `sessionId === lastCorrectSessionId`: nothing happens (it must be a different session).
   - Otherwise: `consecutiveCorrectSessions += 1`; `lastCorrectSessionId = sessionId`; when it reaches 2, remove the item.
   - In exam modes, apply updates when the exam is submitted. Track mistakes for free users too (they see the count; the deck itself is Pro).
9. **Attempt log.** Keep `AttemptRecord { questionId, section, correct, sessionId, mode, ts }`, capped at the most recent 5,000 entries.

---

## 3. BILLING, SECURITY & SERVERLESS-SAFE RESTORE PURCHASE

**Build-time safety:** never create `new Stripe(...)` at module top level. Use a lazy `getStripe()` called inside handlers. If `STRIPE_SECRET_KEY` (or the secret a route needs) is missing, return `503` JSON `{ error: 'billing_unavailable' }`. If `ENTITLEMENT_SIGNING_SECRET` is missing, entitlement routes return `503`, and `GET /api/billing/entitlement` returns `{ isPro: false }`. Pin the Stripe API version in code. Read subscription period end in the way that version requires: in recent API versions `current_period_end` is on the subscription item (`subscription.items.data[0].current_period_end`), not on the subscription.

**Entitlement cookie** `cert608_entitlement`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production. For `pass90` and `dev`, `Max-Age` and token `exp` match `expiresAt`; for `weekly`, `Max-Age` and token `exp` are set to `expiresAt + 7 days` (a 7-day renewal-check grace window) while `expiresAt` remains the actual billing period end so the browser still sends the cookie after day 7 for Stripe renewal verification. Reject any cookie with `plan: 'dev'` whenever `NODE_ENV === 'production'`. Signed payload: `{ typ: 'ent', v: 1, isPro: true, plan: 'pass90' | 'weekly' | 'dev', expiresAt, stripeCustomerId?, subscriptionId?, checkedAt, exp }`.

Routes:
1. `POST /api/billing/checkout` — body `{ plan: 'pass90' | 'weekly' }`. Map the plan to the price ID on the server (`STRIPE_PRICE_90DAY` / `STRIPE_PRICE_WEEKLY`); never accept a price ID from the client. `pass90` → `mode: 'payment'` with `customer_creation: 'always'` (otherwise no Customer exists for restore). `weekly` → `mode: 'subscription'`. Set `metadata.plan` (and `subscription_data.metadata.plan` for weekly). `success_url = ${APP_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`, `cancel_url = ${APP_URL}/pricing`. `APP_URL` = `NEXT_PUBLIC_APP_URL`, or the request origin when it is not set (dev).
2. `POST /api/billing/verify` — body `{ sessionId }`. Retrieve the session from Stripe on the server. Require `status === 'complete'` and `payment_status === 'paid'` (weekly: subscription status `active` or `trialing`). **Compute `expiresAt` from the purchase time, never from "now"**: `pass90` → `session.created * 1000 + 90 days` (re-verifying an old session must not extend access; if already expired, return `{ isPro: false }`); `weekly` → `expiresAt` = the subscription item's current period end, with cookie `Max-Age` and token `exp` set to `expiresAt + 7 days`. Set the cookie and return `{ isPro, plan, expiresAt }`.
3. `GET /api/billing/entitlement` — verify the cookie (explicitly rejecting `plan === 'dev'` when `NODE_ENV === 'production'`) and return `{ isPro, plan, expiresAt }` (never `stripeCustomerId`). For `weekly`, if `Date.now() - checkedAt > 24h` OR `Date.now() > expiresAt`, re-check the subscription with Stripe, then refresh the cookie (new `expiresAt`, token `exp` / `Max-Age` = `expiresAt + 7 days`) or clear it if canceled/unpaid. If Stripe is unreachable, trust the cookie ONLY while `Date.now() <= expiresAt` (never grant Pro during the grace window without confirming renewal). The client calls this on load and on regaining focus, and uses cached status only when offline and never past `expiresAt`.
4. `POST /api/billing/webhook` — read the raw body with `await req.text()` and verify with `stripe.webhooks.constructEvent` and `STRIPE_WEBHOOK_SECRET`. Handle `checkout.session.completed`, `customer.subscription.deleted`, `invoice.payment_failed`: log them, and optionally send a receipt/auto-renewal confirmation email via Resend. Return `200` quickly. Note: there is no database, so the webhook cannot revoke a cookie in a browser. Revocation happens through the 24-hour re-check in route 3. Document this in code comments.
5. `POST /api/billing/portal` — read `stripeCustomerId` ONLY from the verified cookie (never from the request body) and create a Stripe Billing Portal session (`return_url = ${APP_URL}/pricing`). Return `400` for plans without a customer (`dev`).
6. `POST /api/billing/restore` — stateless 2-step email verification (no in-memory Map, no database):
   - **Step 1 `{ action: 'request', email }`:** normalize the email (trim, lowercase). Look up Stripe Customers by email (try the exact address and the lowercase form). A purchase is valid if there is an active/trialing weekly subscription OR a paid `pass90` Checkout Session created within the last 90 days. **Always return the same response shape `{ challengeToken }` with similar timing**, whether or not a purchase exists, so attackers cannot find out who is a customer. Only when a valid purchase exists: generate a 6-digit code with `crypto.randomInt`, set `exp = Date.now() + 10 min`, and schedule sending the code via Resend (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) inside `after()` from `next/server` so email-API latency cannot leak customer status. In non-production without a Resend key, log the code to the server console. The token is signed `{ typ: 'otp', v: 1, email, exp, nonce, codeHash }`, where `codeHash = HMAC(secret, 'otp:' + email + ':' + code + ':' + exp + ':' + nonce)`. When no purchase exists, sign a token with a random `codeHash` that can never match. Never return the code in a response.
   - **Step 2 `{ action: 'verify', email, code, challengeToken }`:** normalize `email` (trim, lowercase), then verify the signature, `typ === 'otp'`, expiry, and normalized `email` match. Recompute `codeHash` and check equal buffer lengths before calling `timingSafeEqual`. Re-check the purchase with Stripe, then set the entitlement cookie (same `expiresAt` and `weekly` grace-window rules as route 2).
   - **Brute-force protection (fail-closed in production):** a 6-digit code with no attempt limit can be guessed in 10 minutes. In production (`NODE_ENV === 'production'`), if `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN` is missing, `/api/billing/restore` (`request` and `verify`) MUST fail closed with `503` `{ error: 'restore_unavailable' }`. With Upstash configured, limit `verify` to 5 attempts per `nonce` and `request` to 3 per email per hour and 20 per IP per hour (rate limiting may be skipped only when `NODE_ENV !== 'production'` for local dev). Document Upstash setup and optional hosting-platform firewall rules in `README.md`.
7. **Dev testing mode (fails closed):** ONLY when `process.env.NODE_ENV !== 'production'` AND `process.env.NEXT_PUBLIC_ENABLE_DEMO_UNLOCK === 'true'`, the Paywall shows a clearly labeled "Dev Mode: Simulate Pro Unlock" button that calls `POST /api/dev/unlock`, which sets a real signed cookie with `plan: 'dev'` for 24 h. In any other case, `/api/dev/unlock` returns `404` and the button does not render; as defense in depth, entitlement and Pro-bank verification also reject any `plan: 'dev'` cookie whenever `NODE_ENV === 'production'`.

---

## 4. CORE USER FLOWS & UI SCREENS

1. **Home / Readiness Dashboard (`/`)**
   - No login. Shows Universal Readiness, progress bars for **Core**, **Type I**, **Type II**, **Type III**, and a weakest-section alert.
   - Primary CTA: **"Start Free 20-Question Diagnostic"** (5 random free-preview questions from each section; no signup).
   - Quick tiles: Study by Section, Mock Exam, Mistakes Deck (live count badge), HVAC Cheat Sheet.
   - A one-line notice, dismissible, linking to `/sources`: "Exams from Jan 1, 2027 use EPA's revised question bank. Check with your testing organization."
2. **Study Mode (`/study`)**
   - Filters: section (Core, Type I, Type II, Type III); "A2L & new rules" (`isA2LOrNewRule`) — Pro; "Beyond the exam: 2026 field rules" (`examScope: 'field'`) — Pro, labeled "Not on the Section 608 exam".
   - Free users see the 10 free-preview questions per section; Pro questions show a lock and open the Paywall.
   - Instant feedback: highlight the correct and the selected option; plain-English `explanation`; collapsible **"Why each choice is right or wrong"** listing each option's `rationale` in the rendered A/B/C/D order; clickable `sourceCitation` linking to `sourceUrl`; Bookmark toggle; "Report issue" button that opens a `mailto:` link to `NEXT_PUBLIC_SUPPORT_EMAIL` with subject `[Cert608] Issue with {questionId}` and a short body template (no backend needed).
3. **Exam Simulator (`/exam`)**
   - Modes: **Free 20-Q Diagnostic** (free; 5 per section; labeled "Practice indicator, not a pass prediction"); **Single-Section Mock (25 Qs)** (Pro); **Universal Mock (100 Qs, 25 per section)** (Pro). Mock exams use `examScope: 'exam'` questions only.
   - Timer presets (EPA sets no federal time limit; testing organizations set their own): `Untimed`, `30 min`, `1 hour`, `2 hours`, `3 hours`. Default: Untimed for the diagnostic, 2 hours for Universal.
   - Question navigator drawer with flag-for-review markers; confirm dialog before submit if any question is unanswered or flagged.
   - Results: per-section pass/fail with score and pass mark; "certifications this score would earn"; topic accuracy breakdown; one-tap **"Review missed questions"**.
4. **Mistakes Deck (`/mistakes`)** — Pro. Free users see the missed count and an upgrade CTA. Shows each active item with `0/2` or `1/2` session-mastery progress; "Review mistakes" starts a new session.
5. **HVAC Quick Reference (`/reference`)** — 100% free. Mobile-readable cards / compact tables (max 3 columns on mobile), each with a clickable eCFR/EPA citation. All numbers come from `regulatoryConstants.ts`:
   - **Pressure classes at 104°F (40 CFR § 82.152):** Low < 45 psia (R-11, R-123, R-113, R-245fa); Medium 45–170 psia (R-114, R-124, R-12, R-134a, R-500); High 170–355 psia (R-22, R-407A, R-407C, R-410A, R-502); Very high: critical temperature < 104°F or > 355 psia (R-13, R-23, R-503, R-508A, R-508B). Use exactly the examples listed in § 82.152.
   - **Required evacuation levels (40 CFR § 82.156(b)):** Table 1, with column headers that say the date refers to when the **recovery/recycling equipment** was manufactured (before vs. on/after Nov 15, 1993), not the appliance. Plus the small-appliance rules (Section 4.5 values below).
   - **Leak repair, two rule sets:** Section 608 / ODS (40 CFR § 82.157): appliances with 50 lb or more of ODS refrigerant. AIM Act / HFC (40 CFR § 84.106, from Jan 1, 2026): 15 lb or more of refrigerant containing an HFC, or a substitute with GWP > 53. Exempt from § 84.106: ODS-only appliances; the residential & light-commercial AC and heat-pump subsector; road & intermodal container transport refrigeration units (final rule published Dec 9, 2026). Same trigger rates for both: 10% comfort cooling and other appliances, 20% commercial refrigeration, 30% IPR. Repair within 30 days (120 if an industrial process shutdown is needed); follow-up verification within 10 days; retrofit/retire plan within 30 days, completed within 1 year; chronic leakers (≥125% of full charge in a calendar year) report to EPA by March 1; records kept 3 years. Label the AIM Act card "Field rule — not on the Section 608 exam".
   - **A2L / A3 safety & cylinders:** A2L = lower toxicity, lower flammability (e.g., R-32, R-454B); A3 = lower toxicity, higher flammability (e.g., R-290, R-600a). Flammable-refrigerant cylinders have left-hand threads and a red band/marking; recovery cylinders are gray with a yellow top; fill no more than 80% of liquid capacity; DOT requalification every 5 years (typically hydrostatic test for DOT-4BA/4BW recovery cylinders; 49 CFR § 180.209); reclaimed refrigerant must meet AHRI Standard 700 (40 CFR § 82.154(d), § 82.164). Mark industry conventions (colors, threads) as "industry practice".
   - **Exam rules (40 CFR Part 82 Subpart F, Appendix D):** 25 questions per section; closed-book proctored pass mark 70% (18/25); open-book/mail-in Type I pass mark 84% (21/25); open-book/mail-in tests (Type I, and per EPA guidance Core taken open-book) cannot count toward Universal; Universal may combine separately passed sections; no federal time limit; certifications do not expire; results and wallet card within 30 days of the test.
6. **Pricing / Paywall (`/pricing` + modal) and Checkout Success (`/checkout/success`)**
   - **Free:** first 10 questions per section (40) with full explanations, the 20-Q Diagnostic, the full Cheat Sheet, readiness tracking, mistakes count.
   - **Pro:** full question bank (640 at launch), unlimited single-section and Universal mocks, Mistakes Deck (2-session mastery), A2L & new-rules filter, field-rules track, offline Pro study.
   - Restore Purchase modal (email → code); Manage Subscription button (weekly subscribers only, calls the portal route); links to `/privacy`, `/terms`, `/sources`.
   - `/checkout/success` is a Server Component page (`export const dynamic = 'force-dynamic'`) that reads `session_id` from `await searchParams` and passes it to a Client Component child (avoids `useSearchParams()` Suspense build errors); the client calls `POST /api/billing/verify`, shows success or a friendly retry, then loads the Pro bank.

### 4.5 Facts the seed questions and reference page must match
- Small appliances (≤ 5 lb, factory-charged, hermetically sealed): with recovery equipment made on/after Nov 15, 1993 → recover 90% (appliance compressor working) or 80% (compressor not working); with recovery equipment made before Nov 15, 1993 → recover 80%; or in either case evacuate to 4 inches of Hg vacuum.
- System-dependent (passive) recovery equipment may not be used on appliances with a full charge over 15 lb (unless permanently attached as a pump-out unit).
- Table 1 (inches Hg vacuum relative to 29.9 in Hg; columns = recovery equipment made before / on-or-after Nov 15, 1993): very high pressure 0/0; high pressure < 200 lb 0/0; high pressure ≥ 200 lb 4/10; medium pressure < 200 lb 4/10; medium pressure ≥ 200 lb 4/15; low pressure 25 mm Hg absolute / 25 mm Hg absolute. Leaking components: lowest level reachable without substantially contaminating the refrigerant, never higher than 0 psig.

### 4.6 Refund policy
"All passes are one-time payments with zero auto-renewal. Because the 14-Day Cram Pass and 90-Day Exam Pass unlock the entire 640+ EN/ES question bank immediately—and you can test 40 questions, the 20-Q diagnostic, cheat sheet, and P-T tool free first—individual passes are non-refundable once unlocked, except for duplicate charges, billing errors, or unresolved technical issues reported within 7 days of purchase. Shop / School Team Pass: full refund within 14 days if no seat codes have been redeemed. Nothing in this policy limits rights you have under applicable law." Render this text on `/terms` and summarize it on `/pricing` (alongside legacy Weekly Cram Pass no-partial-week-refund terms in `/terms`).

---

## 5. SEED DATA & AUTOMATED VERIFICATION

### 5.1 Seed questions
Write **40 original seed questions**: 10 per section in `core.json`, `type1.json`, `type2.json`, `type3.json`, ids `-001` to `-010`, all `isFreePreview: true`, `examScope: 'exam'`, `lastVerifiedDate: "2026-12"`. Ground them in the rules above. `core`, `type1`, and `type2` each have at least 2 A2L/A3 questions (`isA2LOrNewRule: true`), and `type3` has at least 1. Seed questions must NOT be AIM Act questions (free preview must reflect the real exam). No answer letter is correct more than 4 times in a section.

### 5.2 `scripts/validate-questions.ts`
Exit code 1 if any **error**. Print **warnings** (they do not fail by default). With `--strict`, warnings also fail. Checks:
- **Schema (shared zod):** id matches `^(core|type1|type2|type3)-\d{3}$`; id prefix = `section` = file name; options are exactly `A, B, C, D` in that order; 4 unique option texts (case-insensitive, trimmed); every `rationale` is non-empty (≥ 20 chars); valid `correctOptionId`; non-empty `stem`, `explanation`, `topic`, `sourceCitation`; valid enums; `lastVerifiedDate` matches `^\d{4}-(0[1-9]|1[0-2])$`.
- **Source URL:** parsed with `new URL()`; protocol `https:`; host exactly `www.ecfr.gov` or `www.epa.gov`.
- **Free preview:** exactly ids 001–010 in each section are `isFreePreview: true`, and all of them have `examScope: 'exam'`.
- **Scope consistency (errors):**
  1. Any question whose `sourceUrl` contains `/part-84` MUST have `examScope: 'field'`.
  2. Any question with `examScope: 'field'` MUST have a `sourceUrl` containing `/part-84`.
  3. Zero `examScope: 'field'` questions in `type1` or `type3`.
  4. `examScope: 'field'` questions must be `<= 10%` of any section (`core`, `type2`).
- **Duplicates:** zero duplicate ids; near-duplicate stems across the whole bank, using token Jaccard similarity on normalized stems (lowercase, no punctuation, stopwords removed): > 0.85 → error; 0.70–0.85 → warning.
- **Shuffle safety (errors):** check whole option texts with case-insensitive `/\b(all|none)\s+of\s+the\s+above\b/i` and **case-sensitive whole-option anchored** `/^\s*(both\s+)?[A-D]\s+and\s+[A-D]\s*\.?$/` (and `/^\s*[A-D],\s*[A-D],?\s+and\s+[A-D]\s*\.?$/`); check `stem`/`explanation`/`rationale` with **case-sensitive** `/\b(?:[Oo]ption|[Cc]hoice|[Aa]nswer)\s+[A-D]\b/` and `/(?<![\d)])\([A-D]\)/` (avoids false positives on `"HCFC and CFC"`, `"Class A"`, `"answer a question"`, and CFR subsections like `§ 82.154(a)` or `§ 82.156(a)(1)(i)(A)`).
- **Regulatory linter (errors):**
  - Any dollar amount in question text (`/\$\s?\d[\d,]*/`) must be in `ALLOWED_PENALTY_AMOUNTS` from `regulatoryConstants.ts` (currently `$124,426`, `$59,114`, `$472,901`, `$11,823`). This catches every outdated figure (e.g., `$25,000`, `$27,500`, `$32,500`, `$37,500`, `$93,750`, `$117,468`, `$121,275`, `$57,617`, `$460,926`) without needing a complete blocklist.
  - Superseded leak-rate thresholds: `35%` or `15%` within 80 characters of `leak rate`, `commercial refrigeration`, `industrial process`, or `comfort cooling` → error (the bank does not test historical thresholds).
  - Banned terms in any text: `ESCO`, `Mainstream Engineering`, `SkillCat`, `RSES`, `official EPA`, `guaranteed pass`.
- **Answer balance:** in sections with ≥ 40 questions, each `correctOptionId` must be 15–35% of the section (error outside); warn above 30%.
- **Summary output:** counts per section, free-preview count, exam vs. field counts, A2L/new-rule count, difficulty mix, answer-letter distribution.

### 5.3 Unit tests (`src/lib/__tests__/`)
- `examEngine.test.ts`:
  - Shuffling (seeded `rng`) keeps `option.id` ↔ `rationale` pairs intact and grades correctly against `correctOptionId`.
  - Pass mark: `passMark(25) === 18`, `passMark(5) === 4`, `passMark(10) === 7`, `passMark(0) === 0`, using integer math.
  - Universal fails when three sections score 25/25 and one scores 17/25; "earned certifications" lists Core + the passed Types only when Core passes.
  - Small pool (e.g., 10 questions in a section): no duplicates, pass mark `Math.ceil(10*7/10) = 7`, badge data `N/25`.
  - Readiness: 1/1 correct ≠ 100%; zero attempts → 0; `coverageTarget` 0 → 0; Universal = min of sections.
  - Mistakes: clears only after correct answers in 2 distinct sessions; a correct answer in the same session as the miss does not count; a wrong answer resets to 0.
  - Draft restore keeps the question order and option order.
- `signing.test.ts`: round-trip; tampered payload rejected; malformed signatures of different lengths return invalid without throwing; expired token rejected; an `otp` token is rejected where an `ent` token is required (and vice versa); `plan: 'dev'` entitlement is rejected when `NODE_ENV === 'production'`.
- `storage.test.ts`: corrupt JSON falls back to a fresh state; import cannot set entitlement.
- `questions.test.ts`: reads question JSON files directly via `node:fs` and validates every file against the shared zod schema; includes tests verifying the shuffle-safety regexes allow `"HCFC and CFC"`, `"40 CFR § 82.154(a)"`, `"Class A1"`, and `"answer a question"` while catching `"Both A and B"`, `"Option B"`, and `"(B) is correct"`.

---

## 6. EXECUTION PROTOCOL
1. First output a concise **Architecture & Compliance Plan** (routes, data flow, paywall enforcement, SW strategy, test plan).
2. Build the whole application with zero TypeScript, ESLint, or Next.js build errors.
3. Run and pass all FIVE gates before finishing: `npm run validate:questions`, `npm run lint`, `npm test`, `npm run typecheck`, `npm run build`. Report the exit code of each.
4. Provide `.env.example` with comments for: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_90DAY`, `STRIPE_PRICE_WEEKLY`, `ENTITLEMENT_SIGNING_SECRET` (≥ 32 random bytes), `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `UPSTASH_REDIS_REST_URL` (required in production for `/api/billing/restore`; optional in dev), `UPSTASH_REDIS_REST_TOKEN` (required in production for `/api/billing/restore`; optional in dev), `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_LEGAL_ENTITY_NAME`, `NEXT_PUBLIC_ENABLE_DEMO_UNLOCK` (dev only; ignored in production).
5. Write `README.md`: setup, the five gates, Stripe test-mode setup (products, prices, webhook endpoint, Customer Portal with cancellation enabled), restore rate-limit setup, and the yearly regulatory re-verification checklist.
````

---

## PROMPT 2 — Batch Question Generator (50 per run → 640 total)

> **Usage:** Replace every `[SECTION]` with `core`, `type1`, `type2`, or `type3`. Run 3 times per section: 10 seed + 3 × 50 = 160 per section, 640 total.

````markdown
# PROMPT: Cert608 — Original EPA 608 Question Batch Generator (verified 2026-12-12)

Generate **50 original, exam-grade EPA Section 608 practice questions** for section `[SECTION]` (`core` | `type1` | `type2` | `type3`) and append them to `src/data/questions/[SECTION].json` using the exact `Question` schema in `src/types/exam.ts` and the zod schema in `src/lib/questionSchema.ts`.

All new questions: `"isFreePreview": false`, `"lastVerifiedDate": "2026-12"`.

---

## 1. COPYRIGHT, SCHEMA & SHUFFLE-SAFETY RULES
1. **100% original.** Write every stem, option, rationale, and explanation from scratch, from public U.S. federal regulations and standard HVAC/R thermodynamics and service practice. Never copy or closely paraphrase ESCO Institute, Mainstream Engineering, SkillCat, RSES, EPA's confidential test bank, or any commercial or leaked test bank.
2. **Option integrity.** Exactly 4 options with ids `"A"`, `"B"`, `"C"`, `"D"` in that order. Every option has an accurate `rationale` explaining why that choice is right or wrong. Options are shuffled at display time, so:
   - NEVER use "All of the above", "None of the above", "Both A and B", "A and C", or similar.
   - NEVER mention letters in a stem, rationale, or explanation ("Option B is wrong…").
   - Wrong answers must be plausible (real refrigerants, real numbers from other rules), not jokes — however, NEVER use `15%` or `35%` near leak-rate wording (validator rejects superseded thresholds everywhere), and penalty questions may ONLY use the four allowed dollar amounts in Section 3.B.
3. **Answer balance in this batch:** each of A, B, C, D is correct 11–14 times (total 50).
4. **Citations.** Every question has an accurate `sourceCitation` and a `sourceUrl` whose host is exactly `www.ecfr.gov` or `www.epa.gov` (https), deep-linked to the specific section (e.g., `.../part-82/subpart-F/section-82.156`). For pure physics or service-practice questions, cite the most relevant EPA Section 608 page, and keep the citation honest (e.g., "EPA Section 608 technician certification topics; standard service practice").
5. **Don't guess.** If a fact is not in the Truth Table below and you cannot tie it to a specific CFR section, do not write that question.

---

## 2. EXAM SCOPE vs. FIELD SCOPE (read before writing)
- `examScope: "exam"` = content tested on the Section 608 exam (Clean Air Act, 40 CFR Part 82 Subpart F, plus refrigeration fundamentals, safety, A2L/A3 general knowledge). **At least 90% of this batch must be `"exam"`.**
- `examScope: "field"` = current rules that technicians meet on the job but that are reportedly NOT on the revised Section 608 exam: AIM Act ER&R (40 CFR Part 84 Subpart C, e.g., § 84.106 leak repair, § 84.108 automatic leak detection) and Technology Transitions (40 CFR § 84.54). **At most 5 per batch**, only for `core` or `type2`, never for `type1` (small appliances are below 15 lb and the residential AC/heat-pump subsector is exempt) or `type3` (keep AIM Act field-scope questions in `core` and `type2` only). Every `"field"` question MUST cite a `/part-84` eCFR URL, and any question citing `/part-84` MUST be `"field"`.
- Exam-scope leak-repair questions use the Section 608 rule (40 CFR § 82.157, ODS appliances ≥ 50 lb).

### Section topic map (stay in your lane)
- **core:** ozone depletion & global warming (CFC/HCFC/HFC/HFO/HC); Clean Air Act & Montreal Protocol; Section 608 rules (venting ban, sales restriction, technician certification, recordkeeping); substitute refrigerants & oils; three Rs (recover/recycle/reclaim); recovery techniques basics; dehydration & evacuation; safety (A2L/A3 general knowledge, nitrogen, PPE); shipping & cylinders.
- **type1:** small appliances (≤ 5 lb, factory-charged, hermetically sealed); recovery requirements (90/80% or 4 in Hg); system-dependent vs. self-contained recovery; piercing/access valves; R-600a/R-290 small-appliance safety; disposal of small appliances.
- **type2:** high-, medium-, and very-high-pressure appliances (not small appliances or MVACs); leak detection; § 82.157 leak repair; Table 1 evacuation levels; recovery techniques (liquid/vapor, push-pull); recharging; A2L systems (R-32, R-454B) service practice.
- **type3:** low-pressure appliances (chillers: R-123, R-11, R-113, R-245fa, R-1233zd(E), R-514A); leak testing; recovery (liquid first, then vapor; water-cooled recovery condensers); purge units; evacuation to 25 mm Hg absolute; recharging (vapor first to avoid tube freeze-up); rupture disc & safety.

---

## 3. VERIFIED REGULATORY TRUTH TABLE (never contradict; numbers mirror `src/data/regulatoryConstants.ts`)

### A. Exam structure & certification (40 CFR § 82.161; Part 82 Subpart F Appendix D; EPA technician certification pages)
- Sections: Core (Group I), Type I, Type II, Type III — 25 questions each. A Type I/II/III test is 25 Core + 25 Type; Universal is 100 questions. Universal can be taken all at once or by combining separately passed sections.
- Pass mark: 70% on closed-book proctored tests (18/25 in practice). Core plus a Type is required for that Type; passing all four gives Universal.
- Open-book / mail-in Type I: 84% (21/25); open-book/mail-in tests (Type I, and per EPA guidance Core taken open-book) cannot be used toward Universal.
- EPA sets no federal time limit; certifying organizations set their own.
- Certifications do not expire. Certifying organizations give results and issue wallet cards no later than 30 days from the test date.
- Apprentices are exempt only while registered with the U.S. Department of Labor Office of Apprenticeship (or a recognized State Apprenticeship Council), for a maximum of 2 years from first registration, AND while closely and continually supervised by a certified technician.
- Who counts as a technician: anyone who attaches/detaches hoses and gauges to measure pressure, adds or removes refrigerant, or does anything else that violates the integrity of the refrigerant circuit (with the listed exceptions).

### B. Venting, sales, reclamation, disposal, penalties (40 CFR §§ 82.154, 82.155, 82.156, 82.164; 40 CFR § 19.4)
- Knowingly venting Class I/II ODS or non-exempt substitute refrigerants (including HFCs and HFOs) during maintenance, service, repair, or disposal is prohibited.
  - Not prohibited: *de minimis* releases during good-faith recovery/service; substitutes EPA has exempted in specific end-uses (e.g., R-744/CO2, nitrogen, water, ammonia in commercial/industrial refrigeration, certain hydrocarbons such as R-290/R-600a/R-441A in specified end-uses). Do not over-generalize the hydrocarbon exemptions.
- Sale of refrigerant (ODS and most substitutes, including HFCs, since Jan 1, 2018) is restricted to certified technicians, with listed exceptions.
- Civil penalties (CAA § 113, 42 U.S.C. § 7413; 40 CFR § 19.4 Table 1, amounts for penalties assessed on/after Jan 8, 2025, kept for calendar 2026 per OMB Memorandum M-26-11):
  - Civil judicial: up to **$124,426 per day per violation**.
  - Administrative: **$59,114 per day per violation**, total cap **$472,901**.
  - Field citation: **$11,823** per day.
  - Use ONLY these dollar figures. The validator rejects any other dollar amount. (These are adjusted every January; the maintainer updates `regulatoryConstants.ts`.)
- Recovered refrigerant may go back into the same appliance or another appliance owned by the same person without reclamation. Refrigerant sold or transferred to a **new owner** must be reclaimed by an EPA-certified reclaimer to **AHRI Standard 700** purity (40 CFR § 82.154(d), § 82.164; note: § 82.155 covers safe disposal of appliances, not reclamation; exceptions for MVAC/MVAC-like don't apply here).
- Recovery cylinders: gray body with yellow top/shoulder (industry practice, AHRI Guideline K); never fill above 80% of liquid capacity; DOT requalification every 5 years (typically hydrostatic test for DOT-4BA/4BW recovery cylinders; 49 CFR § 180.209); never mix different refrigerants in one recovery cylinder.

### C. Pressure classifications at 104°F (40 CFR § 82.152)
- Low: liquid saturation pressure **< 45 psia** (examples in the rule: R-11, R-123, R-113, R-245fa).
- Medium: **45–170 psia** (R-114, R-124, R-12, R-134a, R-500).
- High: **170–355 psia** (R-22, R-407A, R-407C, R-410A, R-502).
- Very high: critical temperature **< 104°F** OR saturation pressure **> 355 psia** (R-13, R-23, R-503, R-508A, R-508B).
- Guardrails: in classification questions, use only refrigerants listed in § 82.152 as examples. Do not write classification questions about R-32 (it sits right at the 355 psia boundary). Test R-32 on A2L safety, recovery equipment, and Type II coverage instead. Type II covers medium-, high-, and very-high-pressure appliances, except small appliances and MVACs.

### D. Required evacuation levels (40 CFR § 82.156(b))
- **Important:** the "before / on-or-after Nov 15, 1993" split refers to when the **recovery or recycling equipment** was manufactured, NOT the appliance.
- Small appliances: recovery equipment made on/after Nov 15, 1993 → **90%** (appliance compressor working) or **80%** (not working); recovery equipment made before Nov 15, 1993 → **80%**; or in either case evacuate to **4 in Hg vacuum**.
- System-dependent (passive) recovery equipment may not be used on appliances with a full charge over **15 lb** (unless permanently attached as a pump-out unit).
- Table 1 (inches Hg vacuum relative to 29.9 in Hg; before / on-or-after):
  - Very high pressure: **0 / 0**
  - High pressure, < 200 lb: **0 / 0**
  - High pressure, ≥ 200 lb: **4 / 10**
  - Medium pressure, < 200 lb: **4 / 10**
  - Medium pressure, ≥ 200 lb: **4 / 15**
  - Low pressure: **25 mm Hg absolute / 25 mm Hg absolute**
- Leaking components: isolate leaking from non-leaking parts where possible; evacuate non-leaking parts to Table 1 levels; evacuate leaking parts to the lowest level reachable without substantially contaminating the refrigerant, **never higher than 0 psig**.

### E. Leak repair — two rule sets
- **Section 608 / ODS (40 CFR § 82.157) — EXAM scope:** appliances with a full charge of **≥ 50 lb** of Class I/II ODS refrigerant.
- **AIM Act / HFC (40 CFR § 84.106, applies from Jan 1, 2026) — FIELD scope:** appliances with a full charge of **≥ 15 lb** of refrigerant containing an HFC (regulated substance) or a substitute with **GWP > 53**. Pure HFO or hydrocarbon charges (e.g., R-1234yf, R-1234ze(E), R-290, R-744) are below GWP 53 and not covered; HFC/HFO blends such as R-454B are covered. Exempt: appliances containing only ODS refrigerant; the residential & light-commercial AC and heat-pump subsector; road & intermodal container transport refrigeration units (final rule published Dec 9, 2026; reported effective Jan 8, 2027).
- Trigger leak rates (both rules): **10%** comfort cooling (and other covered appliances); **20%** commercial refrigeration; **30%** industrial process refrigeration (IPR).
- Timelines (both rules): repair within **30 days** of the refrigerant addition that showed the exceedance (**120 days** if an industrial process shutdown is required); initial verification test within that window; follow-up verification test within **10 days** of the successful initial test or of reaching normal operating conditions; retrofit/retirement plan within **30 days**, completed within **1 year** of the plan date; chronic leakers (**≥ 125%** of full charge in a calendar year) report to EPA by **March 1** of the next year; keep records **3 years**.
- Automatic leak detection (40 CFR § 84.108, FIELD scope): commercial refrigeration and IPR with **≥ 1,500 lb** of covered refrigerant — new systems installed on/after Jan 1, 2026 at installation (within 30 days); systems installed Jan 1, 2017 – Dec 31, 2025 by **Jan 1, 2027**.
- Technology Transitions (40 CFR § 84.54, FIELD scope): new residential & light-commercial AC/heat-pump systems manufactured or imported from Jan 1, 2025 must use refrigerant with GWP < 700. The May 2026 reconsideration rule removed the installation deadline for systems manufactured or imported before Jan 1, 2025. Do NOT write questions saying it is illegal to install those legacy (e.g., R-410A) systems.

### F. Type III low-pressure practice & A2L/A3 safety
- Low-pressure chillers: pressurize for leak testing with **dry nitrogen** (or by heating the system / controlled hot water) through a pressure regulator — never oxygen or compressed air. Do not exceed **10 psig** (the rupture disc is typically set at **15 psig**). Circulate water through the tubes (or drain them) during evacuation and recovery to prevent freezing. When recharging an evacuated system, add vapor first until the saturation temperature is above freezing, then liquid. Recover liquid first, then vapor.
- **A2L** (lower toxicity, lower flammability; e.g., R-32, R-454B; R-1234yf is A2L but mainly an MVAC/Section 609 refrigerant): use equipment rated for A2L refrigerants; cylinders have **left-hand threads** and a **red band/marking**; ventilate the work area; remove ignition sources; use spark-proof tools; recover refrigerant and purge with nitrogen before brazing.
- **A3** (lower toxicity, higher flammability; e.g., R-290, R-600a): small charge limits set by SNAP/safety standards; spark-proof tools; never braze on a system that still contains refrigerant.

---

## 4. QUALITY, DEDUPLICATION & VALIDATION
1. Read `src/data/questions/[SECTION].json` FIRST. Continue sequential ids from the highest existing id (e.g., `[SECTION]-011`, `[SECTION]-012`, …). Avoid any concept or stem that is already covered.
2. Difficulty mix for this batch: **15 foundational**, **25 exam** (realistic field scenarios), **10 tricky** (high-miss edge cases). Minimum `"isA2LOrNewRule": true` count (A2L/A3 content or rules effective 2025 or later) per 50-question batch: **`core`: ≥ 8**, **`type2`: ≥ 8**, **`type1`: ≥ 5**, **`type3`: ≥ 3**.
3. After appending all 50, run `npm run validate:questions` and `npm test`. Fix every error until both exit with code 0. Review every warning and fix it, or write a one-line reason in your final message.
4. Final message: list the id range added, counts by difficulty/examScope/A2L, and the answer-letter distribution.
````

---

## PROMPT 3 — Final Pre-Launch Audit & Hardening (run after all 640 questions exist)

````markdown
# PROMPT: Cert608 — Final Pre-Launch Production, Security & Compliance Audit

Do a thorough end-to-end audit of the **Cert608** codebase before production launch. Do NOT add new features; ONLY fix bugs, edge cases, compliance gaps, security issues, or performance problems you find.

## Audit Checklist
1. **Question bank integrity**
   - `npm run validate:questions -- --strict` exits 0 (zero errors AND zero warnings).
   - At least 150 questions per section (target 160; 640 total); exactly 10 free-preview questions per section (ids 001–010, all `examScope: 'exam'`); answer letters balanced (15–35% each); field-scope questions ≤ 10% of `core` and `type2` and zero in `type1` and `type3`.
   - No proprietary test-bank names (ESCO, Mainstream, SkillCat, RSES) anywhere in `src/` or `public/`.
   - Re-check `src/data/regulatoryConstants.ts` against current eCFR (40 CFR § 19.4 penalty table, §§ 82.152, 82.156, 82.157, 84.106). If anything changed, update constants and affected questions and their `lastVerifiedDate`.
2. **Store & legal compliance**
   - The independent-study disclaimer renders on Home footer, onboarding banner, Paywall, `/pricing`, and `/sources`; the .gov links are clickable and open in a new tab.
   - `/privacy`, `/terms`, `/sources` return HTTP 200 with no placeholder text (`TODO`, `Lorem ipsum`, `[Insert`, `TBD`).
   - No "Official EPA", "EPA-approved", or "Guaranteed Pass" claims anywhere in `src/` or `public/` (except inside the disclaimer's negative statement).
   - Weekly plan shows price, renewal interval, and how to cancel next to the checkout button.
3. **Security & billing**
   - Stripe is created lazily; `next build` succeeds with no env vars.
   - `/api/dev/unlock` returns 404, the Dev Mode button is absent, and any cookie with `plan: 'dev'` is rejected when `NODE_ENV === 'production'`, even if `NEXT_PUBLIC_ENABLE_DEMO_UNLOCK=true`.
   - **Paywall:** after `npm run build`, search `.next/static` for the stem text of at least 3 Pro questions (ids > 010) — there must be zero matches. `GET /api/questions/pro` without a valid cookie returns 401.
   - Signed tokens include `typ`; an OTP token is rejected as an entitlement cookie (test exists and passes).
   - `/api/billing/verify` computes `expiresAt` from purchase time (re-verifying an old session does not extend access).
   - `/api/billing/restore` returns the same response shape and timing (Resend email sent via `after()`), normalizes emails in both steps, checks buffer lengths before `timingSafeEqual`, never returns the raw code or `stripeCustomerId`, and enforces Upstash rate limiting (failing closed with `503` in production if unconfigured).
   - `/api/billing/portal` reads `stripeCustomerId` only from the verified `HttpOnly` cookie.
   - Webhook verifies the signature using the raw body.
   - Cookie flags: `HttpOnly`, `SameSite=Lax`, `Secure` (prod), `Path=/`.
   - `public/sw.js` bypasses non-GET, cross-origin, `/api/*`, `/checkout/*`, and RSC requests, and is registered only in production.
4. **Mobile UX & assets**
   - Every icon path in `public/manifest.json` and `src/app/layout.tsx` exists in `public/`.
   - `viewport` includes `viewportFit: 'cover'`.
   - No horizontal overflow at 360 px on `/`, `/study`, `/exam`, `/mistakes`, `/reference`, `/pricing`, `/sources`, `/privacy`, `/terms`. If Playwright is available, check automatically with `document.documentElement.scrollWidth <= window.innerWidth`; otherwise review each page's layout code by hand.
   - Offline: after one online visit, the free bank, `/reference`, and the diagnostic work in airplane mode; Pro users can study cached Pro questions offline until `expiresAt`.
5. **Final gate**
   - Run `npm run validate:questions -- --strict`, `npm run lint`, `npm test`, `npm run typecheck`, `npm run build`.
   - Output a concise **Pass/Fail Audit Report** listing every fix made and confirming all 5 commands exit with code 0.
````

---

## Appendix A — Review & Verification Log

Review method: line-by-line review of the v1 prompt and primary-source regulatory checks (2026-12-12), followed by an independent second verification pass and verbatim § 82.152 re-check (2026-12-13).

### A.1 Regulatory / content errors fixed
| # | Severity | v1 problem | v2 fix |
|---|---|---|---|
| R1 | **Critical** | Evacuation dates "before vs. on/after Nov 15, 1993" were tied to the *appliance* ("Equipment manufactured…"). In § 82.156 the date is when the **recovery/recycling equipment** was made. Every evacuation question built on v1 could teach the wrong rule. | Prompt 1 §4.5, reference card, and Prompt 2 §3.D all state the recovery-equipment meaning explicitly. |
| R2 | **Critical** | AIM Act leak-repair content was mixed into the exam bank and counted toward the ≥15% "new rule" quota. The revised 608 exam (from Jan 1, 2027) reportedly does not test AIM Act rules (Section 608 is Clean Air Act), so students could study the wrong leak-repair numbers for the exam. | New `examScope: 'exam' \| 'field'` field. Part 84 content is `field`, capped, excluded from mock exams and free preview, labeled "Not on the Section 608 exam". Exam leak-repair questions use § 82.157. |
| R3 | High | v1 didn't know about the revised Section 608 question bank (only bank from Jan 1, 2027; adds A2L/A3 general knowledge). | Header, Home notice, Prompt 1 intro, and Prompt 2 topic map updated. |
| R4 | High | § 84.106 exemptions were incomplete: missing the **road & intermodal TRU exemption** (final rule published Dec 9, 2026). | Added to reference card and Truth Table E. |
| R5 | High | No guardrail on the May 2026 Technology Transitions change (installation deadline removed for pre-2025 residential AC/HP systems). Question writers could claim installing legacy R-410A systems is illegal. | Field-scope guardrail added (Truth Table E). |
| R6 | Medium | Penalty figures were hard-coded with a short, partly unverifiable blocklist (`$44,539`, `$61,847` could not be matched to any 40 CFR § 19.4 CAA entry). Amounts change every January. | Allow-list approach: only current amounts in `regulatoryConstants.ts` pass. Verified: $124,426 / $59,114 / $472,901 / $11,823 (assessed on/after Jan 8, 2025; kept for 2026 per OMB M-26-11). Added yearly re-verification step. |
| R7 | Medium | High-pressure examples included R-404A and R-454B, which are not § 82.152 examples; medium list missed R-124; very-high list missed R-508A and included R-744; low-pressure omitted R-245fa. | Examples (including low-pressure `R-245fa` verified verbatim) now match § 82.152 exactly; classification questions limited to listed examples. |
| R8 | Medium | Exam rules were missing: Universal can combine separately passed sections; results due within 30 days; open-book/mail-in Core/Type I can't count toward Universal. | Added (Appendix D and EPA guidance verified). Results screen shows "certifications this score would earn". |
| R9 | Medium | § 84.106 applicability stated loosely ("GWP > 53" for all); pure HFO/HC charges not addressed. | Clarified: HFC (regulated substance) or substitute with GWP > 53; pure HFOs/HCs not covered; blends like R-454B covered. |
| R10 | Low | A2L list put R-1234yf next to stationary refrigerants without noting it is mainly MVAC (Section 609). Industry conventions (colors, threads) were presented as federal rules. | Noted; conventions marked "industry practice"; 5-year requalification cited to 49 CFR § 180.209. |
| R11 | Low | ALD (§ 84.108) deadlines missing from "2026–2027" rules. | Added as field scope. |

### A.2 Architecture / security flaws fixed
| # | Severity | v1 problem | v2 fix |
|---|---|---|---|
| S1 | **Critical** | All question JSON would be bundled to the client, so the full Pro bank would be public in the JS bundle. The paywall was client-side only. | Server-only repository; static free bank; `/api/questions/pro` behind the signed cookie; IndexedDB cache for offline Pro; Prompt 3 checks the bundle. |
| S2 | **Critical** | Stateless restore with a 6-digit code and no attempt limit can be brute-forced within the 10-minute window. | Required Upstash rate limiting (fail closed with `503` in production if unconfigured); nonce per challenge; Prompt 3 checks it. |
| S3 | High | Restore step 1 told callers whether an email had purchased (email enumeration). | Same response shape and similar timing for every email; email sent only when a purchase exists. |
| S4 | High | `verify` could be replayed with an old `session_id` to re-issue a fresh 90-day cookie (expiry computed from "now"). | `expiresAt` computed from `session.created`. |
| S5 | High | Webhook "handles" `subscription.deleted` but with no DB it cannot revoke a browser cookie; canceled weekly users kept Pro until cookie expiry. | Entitlement endpoint re-checks weekly subscriptions with Stripe every 24 h; webhook role documented as logging/email only. |
| S6 | High | `mode: 'payment'` Checkout creates no Stripe Customer by default, so restore and portal lookups fail for 90-day buyers. | `customer_creation: 'always'`. |
| S7 | High | OTP challenge token and entitlement cookie used the same secret and format with no type claim (token confusion). | `typ` claim (`ent` / `otp`) checked on verify; test added. |
| S8 | Medium | Client could choose the price; webhook body parsing not specified (JSON parsing breaks signature checks). | Server-side plan→price map; raw `req.text()` for webhook. |
| S9 | Medium | Dev unlock was client-only, so it could not unlock a server-gated Pro bank and could not test the real path. | `/api/dev/unlock` sets a real signed cookie, 404 in production. |
| S10 | Medium | Backup import could have restored entitlement state. | Import is zod-validated and excludes entitlement. |
| S11 | Low | Stripe API change: `current_period_end` moved to subscription items in recent API versions. | Pin API version; read the period end from the item. |

### A.3 Logic / UX flaws fixed
| # | Severity | v1 problem | v2 fix |
|---|---|---|---|
| L1 | High | Mistakes Deck: a correct answer later in the *same* session as the miss would count (only `lastCorrectSessionId` was tracked). | Track `lastWrongSessionId`; same-session answers ignored; only the first answer per session counts. |
| L2 | High | Exam draft didn't persist shuffled option order, so a refresh reshuffled options under saved answers. | `optionOrder` stored in the draft; test added. |
| L3 | High | Shuffling breaks "All/None of the above", "Both A and B", and any rationale that names a letter. | Banned by prompt rules and validator errors. |
| L4 | Medium | Readiness formula: `recentAccuracy` undefined; divide-by-zero when a section is empty; a free user acing 10 free questions would show 100%. | Defined window (last 25), zero guards, coverage measured against the full bank. |
| L5 | Medium | Timer expiry behavior undefined. | Auto-submit; unanswered = wrong; no pause. |
| L6 | Medium | Strict Universal grading hid useful info: EPA certifies Types separately. | Results list earned certifications (Core + passed Types). |
| L7 | Medium | "Report Issue" modal had no destination; legal pages needed an entity/contact but placeholders were banned; refund policy content unspecified. | `mailto:` to `NEXT_PUBLIC_SUPPORT_EMAIL`; env-driven entity name with real defaults; default refund policy (Appendix B decision). |
| L8 | Low | "Cancel anytime in 2 clicks" is a claim that depends on Stripe's portal UI. Auto-renewal terms weren't required next to the button. | Neutral wording; terms shown above the Weekly button. |
| L9 | Low | Timer presets jumped from 30 min to 2 h. | Added 1 hour; sensible defaults. |
| L10 | Low | Question count math: "3 batches × 50 = 150/section = 600+" ignored the 10 seed questions. | 160/section, 640 total, stated everywhere. |

### A.4 Build / tooling / document flaws fixed
| # | Severity | v1 problem | v2 fix |
|---|---|---|---|
| T1 | **Critical** | Prompt 1 was wrapped in a ```` ```markdown ```` fence that contained a ```` ```ts ```` fence, so the outer block closed early and the copied prompt was truncated. | All prompts use 4-backtick outer fences. |
| T2 | **Critical** | URLs were written as `` `[https://…](https://…)` `` inside code spans. Agents may copy the literal brackets, including into the validator's `startsWith` check, which would fail every question. | Plain URLs; validator checks the parsed host exactly. |
| T3 | High | "Zero ESLint errors" required, but no lint script or gate (recent Next.js versions no longer lint during `next build`). | `lint` script + 5th gate. |
| T4 | High | Safe-area padding has no effect on iOS without `viewport-fit=cover`. | `viewport.viewportFit = 'cover'`. |
| T5 | Medium | SW registered in dev causes stale-asset bugs; RSC flight requests and cross-origin requests not addressed; no offline fallback page. | Production-only registration; RSC/cross-origin bypass; `/offline` page; versioned caches. |
| T6 | Medium | "Create actual PNG icons" with no way to produce PNGs; no maskable or Apple touch icon. | `scripts/generate-icons.ts` with `sharp`; maskable + 180 px icons. |
| T7 | Medium | JSON imports are not typed as tuples; casting hides bad data. `@/` alias not configured for Vitest/`tsx`. | Shared zod schema; alias set in both configs. |
| T8 | Medium | Validator "warnings" vs. Prompt 2's "fix every warning until exit 0" contradicted each other (warnings don't change the exit code). Answer-balance rule (warn at 40%) conflicted with Prompt 2 (20–30%). | `--strict` mode; Prompt 2 must fix or justify warnings; Prompt 3 requires strict. Balance: error outside 15–35%, warn above 30%, batch target 11–14 per letter. |
| T9 | Medium | Regex linter for "outdated leak rates as current rules" can't detect "as current". | Bank does not test historical thresholds; any proximity match is an error. |
| T10 | Low | "Last Verified: December 2026" claim with no record of what was checked. | Header lists sources and dates; Appendix C lists sources. |
| T11 | Low | No human expert review step for AI-written legal/technical content. | Runbook step 5. |

### A.5 Second verification pass fixes (v2 → v2.1)
| # | Severity | v2 gap / flaw | v2.1 fix |
|---|---|---|---|
| V1 | High | Runbook `.env.local` omitted `ENTITLEMENT_SIGNING_SECRET`, causing `503` during local unlock testing; step 3 checked `"Study (Pro questions load)"` when only 40 seed questions exist. | Added `ENTITLEMENT_SIGNING_SECRET` to `.env.local` and changed check to `GET /api/questions/pro` (`401` before unlock, `200` after). |
| V2 | High | Prompt 2 allowed wrong options to use "real numbers from other rules" without forbidding `15%`/`35%` leak rates, colliding with the validator. | Explicitly forbade `15%`/`35%` near leak-rate wording even in distractors, and limited penalty numbers to the 4 allowed amounts. |
| V3 | High | Validator checked `/part-84` → `field` only one-way and didn't enforce zero `field` in `type1`/`type3` or the `<= 10%` cap. | Enforced bidirectional `/part-84` ↔ `field`, zero `field` in `type1`/`type3`, and `<= 10%` cap in validator and Prompt 3. |
| V4 | Medium | Uniform seed/batch `isA2LOrNewRule` quotas (`>= 2` seed, `>= 8` batch) didn't fit `type1`/`type3` section scope. | Set per-section quotas (`type3` seed ≥ 1; batches: `core`/`type2` ≥ 8, `type1` ≥ 5, `type3` ≥ 3). |
| V5 | High | Weekly cookie `Max-Age` matched `expiresAt`, so the browser dropped the cookie right at day 7 before `/api/billing/entitlement` could re-check Stripe renewal. | Weekly cookies use `Max-Age` / token `exp` = `expiresAt + 7 days`; `expiresAt` remains period end and triggers Stripe renewal check past expiry. |
| V6 | High | Direct JSON imports inside `server-only` failed when `validate-questions.ts` or Vitest ran in plain Node/`tsx`. | CLI/tests read JSON via `node:fs` + shared zod schema (`questionSchema.ts` without `server-only`), plus `vitest.config.ts` alias if needed. |
| V7 | Medium | `/checkout/success` reading `session_id` via `useSearchParams()` in a page fails `next build` without a `Suspense` boundary. | Server Component page (`force-dynamic`) reads `await searchParams` and passes `session_id` to Client Component child. |
| V8 | Medium | SW cached page HTML routes on `install`, which isn't enough offline without the pages' hashed `/_next/static/*` JS/CSS chunks. | `install` parses each precached HTML response and caches its `/_next/static/...` script and stylesheet assets upfront. |
| V9 | **Critical** | Restore fallback ("startup warning") doesn't hold on serverless and left OTP endpoints unprotected; Step 1 Resend call leaked timing; Step 2 missed email normalization and buffer-length guard. | Restore fails closed (`503`) in production without Upstash; emails sent via `after()`; email normalized in both steps; equal-length check before `timingSafeEqual`. |
| V10 | Medium | Missing defense-in-depth rejection if a `plan: 'dev'` cookie ever reached production. | Entitlement and Pro-bank routes reject `plan === 'dev'` whenever `NODE_ENV === 'production'`. |
| V11 | Medium | Truth Table B header cited `§ 82.155` (safe disposal) for reclamation; § 82.152 low-pressure list omitted `R-245fa`; DOT requalification phrasing and open-book rules weren't unified. | Corrected reclamation citations to `§ 82.154(d)` & `§ 82.164`, verified & added `R-245fa`, qualified DOT-4BA/4BW hydrostatic wording, unified open-book/mail-in text. |
| V12 | High | Validator shuffle-safety patterns could false-positive on `"HCFC and CFC"`, `"Class A1"`, `"answer a question"`, and `"40 CFR § 82.154(a)"`. | Specified case-sensitive whole-option `A and B` regexes, case-sensitive `Option/Choice/Answer [A-D]`, lookbehind on `([A-D])`, and positive/negative regex unit tests. |

---

## Appendix B — Open Product Decisions (owner to confirm)

1. **Refund policy.** Finalized: individual passes (`cram14`, `pass90`) are non-refundable once unlocked except for duplicate charges, billing errors, or unresolved technical issues reported within 7 days; Shop / School Team Pass (`team15`) has a 14-day full refund if zero seat codes are redeemed; Legacy Weekly has no partial-week refunds.
2. **Pricing.** Weekly ($9.99) costs more than the 90-Day Pass ($24.99) after 3 weeks. That is fine if intended (short-term crammers); confirm.
3. **Field-rules track.** v2 keeps AIM Act / Technology Transitions content as a labeled Pro "beyond the exam" track. Alternative: drop it entirely to stay exam-only.
4. **Legal review.** `/terms` and `/privacy` text is written by an AI agent. Have counsel review before taking payments, especially auto-renewal disclosures for states with automatic-renewal laws (e.g., California).
5. **Rate limiting provider.** v2.1 requires Upstash in production for `/api/billing/restore` and fails closed with `503` if unconfigured. Alternative: add an explicit opt-in environment flag only if relying on a hosting-platform WAF/firewall rate-limit rule instead.

---

## Appendix C — Sources Verified (2026-12-12; § 82.152 re-checked 2026-12-13)

- 40 CFR § 82.152 (definitions & pressure-class examples, including R-245fa verified verbatim) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152
- 40 CFR § 82.154(d) & § 82.164 (sale of used refrigerant; reclaimer certification to AHRI Standard 700; § 82.155 covers safe disposal of appliances) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.154 and https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.164
- 40 CFR § 82.156 (evacuation; dates refer to recovery equipment) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156
- 40 CFR Part 82 Subpart F, Appendix D (exam format, 70% / 84%, mail-in not toward Universal, 30-day results and cards) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/appendix-Appendix%20D%20to%20Subpart%20F%20of%20Part%2082
- 40 CFR § 84.106 (HFC leak repair; exemptions; 10/20/30%; 30/120 days; 125%; March 1; 3-year records) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106
- 40 CFR § 84.108 (automatic leak detection; Jan 1, 2027 for existing ≥ 1,500 lb systems) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.108
- 40 CFR § 19.4 (CAA 7413(b) $124,426; 7413(d)(1) $59,114 / $472,901; 7413(d)(3) $11,823) — https://www.ecfr.gov/current/title-40/chapter-I/subchapter-A/part-19/section-19.4
- EPA — Regulatory Actions for Managing HFC Use and Reuse (TRU leak-repair exemption final rule, FR Dec 9, 2026) — https://www.epa.gov/hfcs/regulatory-actions-managing-hfc-use-and-reuse
- EPA — Section 608 Technician Certification Requirements (credentials do not expire; open-book Core/Type I not toward Universal) — https://www.epa.gov/section608/section-608-technician-certification-requirements
- Federal Register, May 26, 2026 — Technology Transitions reconsideration final rule (91 FR 31284), via Holland & Knight summary.
- OMB Memorandum M-26-11 (keep 2025 civil penalty amounts for 2026), as cited in agencies' 2026 inflation-adjustment notices (e.g., USDA, FR Oct 26, 2026).
- ACHR News, "What You Need to Know About the New Section 608 Exam" (Sep 19, 2026); RETA-RSES update (Dec 7, 2026) — revised bank only from Jan 1, 2027. *Reported by trade press and certifying orgs; not yet on EPA's pages at verification time.*
