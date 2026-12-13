import Link from 'next/link';
import { ExternalLink, Flame, Thermometer } from 'lucide-react';
import { REFERENCE_DATA } from '@/data/referenceTables';
import { LAST_VERIFIED } from '@/data/regulatoryConstants';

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
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          HVAC Section 608 Quick Reference
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          100% free regulatory cheat sheet grounded in Title 40 CFR. Last verified{' '}
          <span className="font-mono">{LAST_VERIFIED}</span>.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/drills?tab=table1"
            className="tactile-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)]"
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Practice Table 1 Speed-Drill</span>
          </Link>
          <Link
            href="/drills?tab=pt"
            className="tactile-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            <Thermometer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Interactive P-T &amp; Glide Lab</span>
          </Link>
        </div>
      </header>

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
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{pressureClasses.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-semibold">Class</th>
                <th className="py-2 pr-3 font-semibold">At 104°F</th>
                <th className="py-2 font-semibold">Rule Examples</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {pressureClasses.rows.map((row) => (
                <tr key={row.classification}>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                    {row.classification}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[var(--ink-primary)] tabular-nums">
                    {row.thresholdAt104F}
                  </td>
                  <td className="py-2.5 text-[var(--ink-secondary)]">
                    {row.examples}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-[var(--ink-muted)]">{pressureClasses.note}</p>
      </section>

      {/* 2. Required Evacuation Levels */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {evacuationTable.title}
          </h2>
          <a
            href={evacuationTable.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{evacuationTable.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <p className="mt-2 rounded-lg bg-[var(--surface-soft)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
          {evacuationTable.smallAppliance.dateNote}
        </p>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-semibold">Appliance Category</th>
                <th className="py-2 pr-3 font-semibold">
                  Recovery Eq. Before Nov 15, 1993
                </th>
                <th className="py-2 font-semibold">
                  Recovery Eq. On/After Nov 15, 1993
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {evacuationTable.tableRows.map((row) => (
                <tr key={row.applianceType}>
                  <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">
                    {row.applianceType}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[var(--ink-secondary)] tabular-nums">
                    {row.beforeNov15_1993}
                  </td>
                  <td className="py-2.5 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {row.onOrAfterNov15_1993}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)]">
          <p>
            <strong className="text-[var(--ink-primary)]">Small appliances (≤ 5 lb):</strong>{' '}
            Recovery eq. on/after Nov 15, 1993 → {evacuationTable.smallAppliance.onOrAfterNov15_1993_workingCompressor} if compressor works,{' '}
            {evacuationTable.smallAppliance.onOrAfterNov15_1993_nonWorkingCompressor} if non-working; before Nov 15, 1993 → {evacuationTable.smallAppliance.beforeNov15_1993}.
            Passive (system-dependent) recovery is barred above {evacuationTable.smallAppliance.passiveEquipmentMaxChargeLb} lb.
          </p>
          <p>{evacuationTable.leakingRule}</p>
        </div>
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
              className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{leakRepairExam.citationLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
            {leakRepairExam.threshold}
          </p>

          <ul className="mt-3 space-y-1.5 text-xs text-[var(--ink-secondary)]">
            {leakRepairExam.rates.map((r) => (
              <li key={r.category} className="flex items-center justify-between border-b border-[var(--border-hairline)] py-1.5">
                <span>{r.category}</span>
                <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                  {r.rate}/yr
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Repair within {leakRepairExam.timelines.repairDays} days ({leakRepairExam.timelines.industrialShutdownRepairDays} days if industrial process shutdown needed). Follow-up verification within {leakRepairExam.timelines.followUpVerificationDays} days of normal operation. Retrofit/retire plan within {leakRepairExam.timelines.retrofitPlanDays} days (complete in {leakRepairExam.timelines.retrofitCompletionYears} yr). Chronic leakers (≥ {leakRepairExam.timelines.chronicLeakPercent}%/yr) report to EPA by {leakRepairExam.timelines.chronicLeakReportDeadline}. Retain records {leakRepairExam.timelines.recordRetentionYears} years.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--warning)] bg-[var(--card)] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-block rounded-md bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--warning)]">
                Field rule — not on the Section 608 exam
              </span>
              <h2 className="mt-1.5 text-base font-bold text-[var(--ink-primary)]">
                AIM Act / HFC Leak Repair
              </h2>
            </div>
            <a
              href={leakRepairField.citationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{leakRepairField.citationLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
            {leakRepairField.threshold}
          </p>
          <p className="mt-2 text-xs text-[var(--ink-secondary)]">
            Uses the same 10% / 20% / 30% trigger rates, 30/120-day repair deadlines, and 125% March 1 reporting as § 82.157. Pure HFO/HC charges below GWP 53 (e.g., R-1234yf, R-290, R-744) are not covered; HFC/HFO blends like R-454B are covered.
          </p>
          <div className="mt-3">
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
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

      {/* 4. A2L/A3 & Cylinders */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {safetyAndCylinders.title}
          </h2>
          <a
            href={safetyAndCylinders.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{safetyAndCylinders.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <dl className="mt-3 divide-y divide-[var(--border-hairline)] text-xs sm:text-sm">
          {safetyAndCylinders.items.map((item) => (
            <div key={item.label} className="py-2.5 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-[var(--ink-primary)]">
                {item.label}
              </dt>
              <dd className="mt-1 text-[var(--ink-secondary)] sm:col-span-2 sm:mt-0">
                {item.detail}
              </dd>
            </div>
          ))}
        </dl>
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
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{examRules.citationLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <dl className="mt-3 divide-y divide-[var(--border-hairline)] text-xs sm:text-sm">
          {examRules.items.map((item) => (
            <div key={item.label} className="py-2.5 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-[var(--ink-primary)]">
                {item.label}
              </dt>
              <dd className="mt-1 text-[var(--ink-secondary)] sm:col-span-2 sm:mt-0">
                {item.detail}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
