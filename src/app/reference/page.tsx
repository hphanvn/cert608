import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Flame, Thermometer } from 'lucide-react';
import {
  ExamPassMeterSvg,
  LeakRateDialSvg,
  PressureSpectrumSvg,
  RecoveryCylinderSvg,
} from '@/components/HvacGraphics';
import { JsonLd } from '@/components/JsonLd';
import { PrintPageButton } from '@/components/PrintPageButton';
import { REFERENCE_DATA } from '@/data/referenceTables';
import {
  CIVIL_PENALTIES,
  FIELD_SAFETY_DISCLAIMER,
  LAST_VERIFIED,
  MANDATORY_DISCLAIMER,
} from '@/data/regulatoryConstants';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Free EPA 608 Cheat Sheet (2027) — Table 1, Leak Rates & A2L',
  description:
    'Printable 2027 EPA Section 608 cheat sheet: 104°F pressure classes, Table 1 evacuation levels, 10%/20%/30% leak-rate triggers, A2L/A3 cylinders, and § 19.4 penalties.',
  path: '/reference',
  ogType: 'article',
  publishedTime: LAST_VERIFIED,
  modifiedTime: LAST_VERIFIED,
  keywords: [
    'EPA 608 cheat sheet',
    'EPA 608 Table 1 evacuation chart',
    'EPA 608 study guide PDF',
    'EPA 608 2027 A2L cheat sheet',
  ],
  hasColocatedOgImage: true,
});

const PRESSURE_TONES = [
  'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]',
  'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]',
  'border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]',
  'border-[var(--error)] bg-[var(--error-soft)] text-[var(--error)]',
] as const;

export default function ReferencePage() {
  const {
    pressureClasses,
    evacuationTable,
    leakRepairExam,
    leakRepairField,
    safetyAndCylinders,
    examRules,
  } = REFERENCE_DATA;

  return (
    <div className="space-y-6">
      <JsonLd
        data={[
          buildArticleJsonLd({
            title: 'HVAC 608 Cheat Sheet — 40 CFR 82 & 2027 A2L Reference',
            description:
              'Printable 2027 EPA Section 608 quick reference: pressure classifications at 104°F, Table 1 evacuation levels, leak-repair triggers, A2L cylinder markings, and civil penalties.',
            path: '/reference',
            citations: [
              pressureClasses.citationUrl,
              evacuationTable.citationUrl,
              leakRepairExam.citationUrl,
              leakRepairField.citationUrl,
              safetyAndCylinders.citationUrl,
              examRules.citationUrl,
            ],
          }),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Cheat Sheet', path: '/reference' },
          ]),
        ]}
      />
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            HVAC 608 Cheat Sheet
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
            40 CFR 82 visual guide · Verified <span className="font-mono">{LAST_VERIFIED}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <PrintPageButton />
          <Link
            href="/drills?tab=table1"
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-4 text-xs font-bold text-[var(--accent)]"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>Vacuum Drill</span>
          </Link>
          <Link
            href="/drills?tab=pt"
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-xs font-bold text-[var(--ink-primary)] hover-surface"
          >
            <Thermometer className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>P-T Gauge</span>
          </Link>
        </div>
      </header>

      <div className="hidden rounded-xl border border-gray-300 px-3 py-2 text-xs print:block">
        <strong>Cert608 (www.cert608.com)</strong> — Free 20-Q 2027 EPA 608 Diagnostic (English &amp; Español) · Full 640-Q Bank &amp; Team Passes at www.cert608.com/schools
      </div>

      {/* 1. Pressure Classifications */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {pressureClasses.title}
          </h2>
          <a
            href={pressureClasses.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{pressureClasses.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3">
          <PressureSpectrumSvg />
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {pressureClasses.rows.map((row, idx) => (
            <div
              key={row.classification}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5"
            >
              <span
                className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                  PRESSURE_TONES[idx] ?? PRESSURE_TONES[0]
                }`}
              >
                {row.classification}
              </span>
              <p className="mt-2 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                {row.thresholdAt104F}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {row.examples}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[var(--ink-muted)]">{pressureClasses.note}</p>
      </section>

      {/* 2. Required Evacuation Levels (Table 1 & Type I) */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {evacuationTable.title}
          </h2>
          <a
            href={evacuationTable.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{evacuationTable.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <p className="mt-2 rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-bold text-[var(--accent)]">
          {evacuationTable.smallAppliance.dateNote}
        </p>

        {/* Semantic Table 1 for crawlability & clean mobile/print layout */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                <th scope="col" className="py-2 pr-3">Appliance</th>
                <th scope="col" className="px-2.5 py-2 text-center">Before 11/15/93</th>
                <th scope="col" className="px-2.5 py-2 text-center text-[var(--accent)]">
                  On/After 11/15/93
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {evacuationTable.tableRows.map((row) => (
                <tr key={row.applianceType}>
                  <td className="py-2.5 pr-3 font-bold text-[var(--ink-primary)]">
                    {row.applianceType}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-mono font-bold text-[var(--ink-secondary)] tabular-nums">
                    {row.beforeNov15_1993}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-mono font-bold text-[var(--accent)] tabular-nums">
                    {row.onOrAfterNov15_1993}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Small Appliance (Type I) Visual Strip */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
              Type I Working Compressor (≥11/15/93)
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--ink-primary)]">
              {evacuationTable.smallAppliance.onOrAfterNov15_1993_workingCompressor}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
              Type I Dead Compressor / Before 11/15/93
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--ink-primary)]">
              {evacuationTable.smallAppliance.onOrAfterNov15_1993_nonWorkingCompressor}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
              Passive Recovery Limit
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--ink-primary)]">
              ≤ {evacuationTable.smallAppliance.passiveEquipmentMaxChargeLb} lb (Type I ≤ {evacuationTable.smallAppliance.thresholdWeightLb} lb)
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-[var(--ink-secondary)]">{evacuationTable.leakingRule}</p>
      </section>

      {/* 3. Dual Leak Repair Rules */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              {leakRepairExam.title}
            </h2>
            <a
              href={leakRepairExam.citationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{leakRepairExam.citationLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            {leakRepairExam.threshold}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <LeakRateDialSvg percent={10} label="Comfort" />
            <LeakRateDialSvg percent={20} label="Commercial" />
            <LeakRateDialSvg percent={30} label="Industrial" />
          </div>

          <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs font-bold">
            <span className="rounded-lg bg-[var(--surface-soft)] px-2.5 py-1.5 text-[var(--ink-primary)]">
              {leakRepairExam.timelines.repairDays}d Repair
            </span>
            <span className="rounded-lg bg-[var(--surface-soft)] px-2.5 py-1.5 text-[var(--ink-primary)]">
              {leakRepairExam.timelines.industrialShutdownRepairDays}d IPR Shutdown
            </span>
            <span className="rounded-lg bg-[var(--surface-soft)] px-2.5 py-1.5 text-[var(--ink-primary)]">
              {leakRepairExam.timelines.followUpVerificationDays}d Verify
            </span>
            <span className="rounded-lg bg-[var(--surface-soft)] px-2.5 py-1.5 text-[var(--ink-primary)]">
              {leakRepairExam.timelines.retrofitCompletionYears}yr Retrofit
            </span>
            <span className="rounded-lg bg-[var(--warning-soft)] px-2.5 py-1.5 text-[var(--warning)]">
              ≥{leakRepairExam.timelines.chronicLeakPercent}% → Mar 1
            </span>
            <span className="rounded-lg bg-[var(--surface-soft)] px-2.5 py-1.5 text-[var(--ink-primary)]">
              {leakRepairExam.timelines.recordRetentionYears}yr Records
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--warning)] bg-[var(--card)] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-block rounded-md bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--warning)]">
                Field Only — Not on 608 Exam
              </span>
              <h2 className="mt-1.5 text-base font-bold text-[var(--ink-primary)]">
                AIM Act / HFC Leak Repair
              </h2>
            </div>
            <a
              href={leakRepairField.citationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{leakRepairField.citationLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
            {leakRepairField.threshold}
          </p>
          <p className="mt-2 text-xs text-[var(--ink-secondary)]">
            Same 10% / 20% / 30% trigger rates, 30/120-day deadlines, and 125% March 1 reporting as § 82.157. Covers R-454B; excludes GWP &lt; 53 (R-1234yf, R-290, R-744).
          </p>
          <div className="mt-3">
            <p className="text-xs font-bold text-[var(--ink-primary)]">
              Exempt from § 84.106:
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-[var(--ink-secondary)]">
              {leakRepairField.exemptions.map((ex) => (
                <li key={ex}>{ex}</li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-xs text-[var(--ink-muted)]">{leakRepairField.aldNote}</p>
        </section>
      </div>

      {/* 4. Cylinders & A2L/A3 Safety */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {safetyAndCylinders.title}
          </h2>
          <a
            href={safetyAndCylinders.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{safetyAndCylinders.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-1 items-center gap-6 md:grid-cols-3">
          <div className="flex flex-col items-center">
            <RecoveryCylinderSvg />
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 font-mono text-[11px] font-bold">
              <span className="rounded-md bg-[var(--surface-soft)] px-2 py-1 text-[var(--ink-primary)]">
                5-Yr DOT
              </span>
              <span className="rounded-md bg-[var(--error-soft)] px-2 py-1 text-[var(--error)]">
                LH Valve (A2L/A3)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:col-span-2">
            {safetyAndCylinders.items.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5"
              >
                <p className="text-xs font-bold text-[var(--ink-primary)]">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Exam Rules & Penalties */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {examRules.title}
          </h2>
          <a
            href={examRules.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{examRules.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ExamPassMeterSvg passPercent={70} label="Closed-Book Proctored (18/25)" />
          <ExamPassMeterSvg passPercent={84} label="Mail-In Type I (21/25)" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl bg-[var(--error-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--error)]">Judicial / Day</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
              {CIVIL_PENALTIES.judicialPerDay}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--warning-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--warning)]">Admin / Day</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
              {CIVIL_PENALTIES.administrativePerDay}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Admin Cap</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
              {CIVIL_PENALTIES.administrativeCap}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Field Citation</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
              {CIVIL_PENALTIES.fieldCitationPerDay}
            </p>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-[var(--border-hairline)] text-xs sm:text-sm">
          {examRules.items.slice(0, 4).map((item) => (
            <div key={item.label} className="py-2.5 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-bold text-[var(--ink-primary)]">{item.label}</dt>
              <dd className="mt-1 text-[var(--ink-secondary)] sm:col-span-2 sm:mt-0">
                {item.detail}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5 print:hidden">
        <div>
          <p className="text-sm font-bold text-[var(--ink-primary)]">
            Ready to test yourself on these numbers?
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Take the free 20-question diagnostic or read section-by-section 2027 study guides.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/exam?mode=diagnostic"
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <span>Start Free 20-Q Quiz</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/guides"
            className="tactile-press inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            Study Guides
          </Link>
        </div>
      </div>

      <div className="rounded-xl bg-[var(--surface-soft)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)] print:border print:border-gray-300 print:bg-transparent print:p-2 print:text-[10px] print:text-gray-600">
        <p className="font-semibold text-[var(--ink-primary)] print:text-gray-700">
          {MANDATORY_DISCLAIMER}
        </p>
        <p className="mt-1">
          {FIELD_SAFETY_DISCLAIMER} Study online free at https://www.cert608.com
        </p>
      </div>
    </div>
  );
}
