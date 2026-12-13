import type { Metadata } from 'next';
import Link from 'next/link';
import {
  DRIVING_SAFETY_WARNING,
  FIELD_SAFETY_DISCLAIMER,
  LEGACY_WEEKLY_REFUND_TEXT,
  MANDATORY_DISCLAIMER,
  PRICING_PLANS,
  REFUND_POLICY_TEXT,
} from '@/data/regulatoryConstants';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service',
  description:
    'Cert608 Terms of Service, independent educational aid disclosures, one-time pass terms, and refund policy.',
  path: '/terms',
});

const LEGAL_ENTITY =
  process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim() || 'Cert608';
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';
const GOVERNING_JURISDICTION =
  process.env.NEXT_PUBLIC_GOVERNING_JURISDICTION?.trim() ||
  process.env.NEXT_PUBLIC_GOVERNING_STATE?.trim();

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-[68ch] space-y-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-8">
      <header className="border-b border-[var(--border-hairline)] pb-4">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Terms of Service
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Operated by {LEGAL_ENTITY} · Effective December 2026
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          1. Acceptance of Terms &amp; Eligibility
        </h2>
        <p>
          By accessing or using Cert608 (the &ldquo;Service&rdquo;), creating an account, or purchasing any pass, you agree to be bound by these Terms of Service and our{' '}
          <Link href="/privacy" className="font-semibold text-[var(--accent)] hover:underline">
            Privacy Policy
          </Link>
          . If you do not agree, do not use the Service.
        </p>
        <p>
          You must be at least 18 years old, or at least 13 years old with the consent and supervision of a parent, legal guardian, or authorized school/CTE instructor. No one under age 13 may use the Service. Schools, training centers, and employers purchasing Team Passes warrant that they have authority to invite participating students or employees and have obtained any required consents. Cert608 is an independent study aid and does not act as a FERPA &ldquo;school official&rdquo; or a system of official educational records.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          2. Independent Educational Aid — No Certification Guarantee
        </h2>
        <p>{MANDATORY_DISCLAIMER}</p>
        <p>
          {LEGAL_ENTITY} provides original practice materials strictly for exam study and general educational reference. Use of the Service does not administer an official EPA Section 608 examination, does not issue technician certification cards, does not constitute legal or regulatory compliance advice, and does not guarantee a passing exam score.
        </p>
        <p>
          Shareable Readiness Score Sheets reflect self-reported or synced practice activity only and are not official EPA credentials or employer/proctor verifications.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          3. Field Safety, Flammable Refrigerants (A2L/A3) &amp; Driving Warning
        </h2>
        <p>{FIELD_SAFETY_DISCLAIMER}</p>
        <p>
          Practice questions, P-T calculators, and evacuation drills do not replace hands-on supervision, OEM service procedures, or site-specific safety protocols for pressure testing, recovery, or handling A2L/A3 flammable refrigerants. You assume all risk associated with any field or shop work you perform.
        </p>
        <p>{DRIVING_SAFETY_WARNING}</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          4. Paid Passes, Team Seats, Taxes &amp; Acceptable Use
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong className="text-[var(--ink-primary)]">
              {PRICING_PLANS.cram14.name} ({PRICING_PLANS.cram14.priceDisplay} one-time):
            </strong>{' '}
            {PRICING_PLANS.cram14.summary}
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">
              {PRICING_PLANS.pass90.name} ({PRICING_PLANS.pass90.priceDisplay} one-time):
            </strong>{' '}
            {PRICING_PLANS.pass90.summary}
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">
              {PRICING_PLANS.team15.name} ({PRICING_PLANS.team15.priceDisplay} one-time):
            </strong>{' '}
            {PRICING_PLANS.team15.summary}
          </li>
        </ul>
        <p>
          All prices are stated in U.S. dollars (USD) and exclude any applicable sales, use, or value-added taxes unless itemized at Stripe Checkout.
        </p>
        <p>
          Individual passes are personal and non-transferable; Team Pass seats are limited to the seat cap for the purchasing organization and are non-transferable once redeemed (removing a member revokes their access without restoring a claimed seat). You may not share individual credentials, scrape or automate extraction of the question bank, commercially redistribute content, or submit abusive, false, or unauthorized names on Readiness Reports. {LEGAL_ENTITY} may suspend or revoke access without notice for abuse, fraud, or payment disputes/chargebacks.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          5. Refund Policy &amp; Classmate Referral Program
        </h2>
        <p>{REFUND_POLICY_TEXT}</p>
        <p>{LEGACY_WEEKLY_REFUND_TEXT}</p>
        <p>
          To request an eligible refund for a duplicate charge, billing error, unresolved technical issue reported within 7 days of purchase, or an unredeemed Shop / School Team Pass within 14 days of purchase, email{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>{' '}
          from or including the checkout receipt email address. Purchases made through the Apple App Store or Google Play (where applicable) are governed by those stores&rsquo; respective refund policies.
        </p>
        <p>
          Issuing a full refund or non-referral refund, or filing a payment dispute/chargeback, immediately revokes the associated pass, Team Pass seats, and any associated referral code.
        </p>
        <p>
          <strong className="text-[var(--ink-primary)]">Classmate Referral Program:</strong>{' '}
          Eligible individual 90-Day Exam Pass and 14-Day Cram Pass purchasers receive a personal <code className="font-mono text-xs">CLASS-XXXXXX</code> code. Friends who purchase a 90-Day Exam Pass using a valid code receive a $5 discount, and the referrer receives an automatic $5 partial refund to their original payment method (capped at 4 rewarded redemptions on the 90-Day Pass and 2 on the 14-Day Pass). Self-referrals, duplicate buyer redemptions, automated/bulk coupon-site posting, and fraudulent transactions are prohibited and may result in referral revocation.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          6. Intellectual Property
        </h2>
        <p>
          While federal regulations and statutory tables cited are in the public domain, all original practice question text, explanations, software code, and interface design remain the property of {LEGAL_ENTITY} and may not be redistributed or scraped commercially.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          7. Disclaimer of Warranties (&ldquo;AS IS&rdquo;)
        </h2>
        <p className="font-semibold uppercase text-[var(--ink-primary)]">
          THE SERVICE, PRACTICE QUESTIONS, REGULATORY SUMMARIES, P-T TOOLS, AND DRILLS ARE PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE,&rdquo; WITHOUT WARRANTIES OF ANY KIND, EXPRESS, IMPLIED, OR STATUTORY, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, ACCURACY, COMPLETENESS, UNINTERRUPTED AVAILABILITY, OR NON-INFRINGEMENT, TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          8. Limitation of Liability
        </h2>
        <p className="font-semibold uppercase text-[var(--ink-primary)]">
          TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, {LEGAL_ENTITY} AND ITS OWNERS, OFFICERS, EMPLOYEES, AND SUPPLIERS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE DAMAGES—INCLUDING FAILED EXAM FEES, RETEST COSTS, LOST WAGES, LOST PROFITS, EQUIPMENT DAMAGE, REGULATORY FINES, OR PERSONAL INJURY—ARISING OUT OF OR RELATED TO YOUR USE OF THE SERVICE.
        </p>
        <p className="font-semibold uppercase text-[var(--ink-primary)]">
          TOTAL CUMULATIVE LIABILITY OF {LEGAL_ENTITY} FOR ALL CLAIMS ARISING OUT OF OR RELATED TO THE SERVICE SHALL NOT EXCEED THE GREATER OF (A) THE TOTAL FEES ACTUALLY PAID BY YOU TO {LEGAL_ENTITY} IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM OR (B) FIFTY U.S. DOLLARS ($50).
        </p>
        <p>
          Nothing in these Terms limits or waives statutory consumer rights or liabilities that cannot lawfully be excluded or limited under applicable law.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          9. Indemnification
        </h2>
        <p>
          You (and, for Team Passes, the purchasing organization) agree to defend, indemnify, and hold harmless {LEGAL_ENTITY} and its owners, personnel, and suppliers from any third-party claims, liabilities, damages, and reasonable legal fees arising out of your misuse of the Service, violation of these Terms, field or shop work performed, or unauthorized student or employee invitations.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          10. Governing Law, Changes &amp; Contact
        </h2>
        <p>
          {GOVERNING_JURISDICTION
            ? `These Terms are governed by the laws of ${GOVERNING_JURISDICTION} (including applicable federal laws), without regard to conflict-of-law principles, and any dispute not resolved informally shall be brought exclusively in the courts of ${GOVERNING_JURISDICTION}, except where mandatory consumer-protection law requires otherwise.`
            : `These Terms are governed by the laws of the jurisdiction in which ${LEGAL_ENTITY} is domiciled, without regard to conflict-of-law principles.`}
        </p>
        <p>
          If any provision of these Terms is held unenforceable, the remaining provisions remain in full force. {LEGAL_ENTITY} is not liable for delays or failures caused by events beyond its reasonable control, and may update the Service or these Terms from time to time by posting a revised effective date.
        </p>
        <p>
          Questions regarding purchases, refunds, or these Terms should be sent to{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
