import {
  EVACUATION_TABLE_1,
  SMALL_APPLIANCE_EVACUATION,
} from '@/data/regulatoryConstants';
import type { Locale } from '@/types/exam';

export interface Table1Scenario {
  id: string;
  prompt: Record<Locale, string>;
  choices: string[];
  correctAnswer: string;
  citation: string;
}

const ALL_TABLE1_ANSWERS = [
  '0 in Hg',
  '4 in Hg',
  '10 in Hg',
  '15 in Hg',
  '25 mm Hg abs',
  '90% (or 4 in Hg vacuum)',
  '80% (or 4 in Hg vacuum)',
] as const;

export function buildTable1Scenarios(): Table1Scenario[] {
  const scenarios: Table1Scenario[] = [];

  for (const row of EVACUATION_TABLE_1) {
    scenarios.push({
      id: `t1-before-${row.applianceType}`,
      prompt: {
        en: `${row.applianceType} · Recovery machine built BEFORE Nov 15, 1993`,
        es: `${row.applianceType} · Máquina de recuperación fabricada ANTES del 15 nov 1993`,
      },
      choices: ['0 in Hg', '4 in Hg', '10 in Hg', '15 in Hg', '25 mm Hg abs'],
      correctAnswer: row.beforeNov15_1993,
      citation: '40 CFR § 82.156(b), Table 1',
    });

    scenarios.push({
      id: `t1-after-${row.applianceType}`,
      prompt: {
        en: `${row.applianceType} · Recovery machine built ON/AFTER Nov 15, 1993`,
        es: `${row.applianceType} · Máquina de recuperación fabricada EL/DESPUÉS del 15 nov 1993`,
      },
      choices: ['0 in Hg', '4 in Hg', '10 in Hg', '15 in Hg', '25 mm Hg abs'],
      correctAnswer: row.onOrAfterNov15_1993,
      citation: '40 CFR § 82.156(b), Table 1',
    });
  }

  scenarios.push(
    {
      id: 't1-small-working',
      prompt: {
        en: 'Small appliance (≤ 5 lb) · Working compressor · Recovery eq. ON/AFTER Nov 15, 1993',
        es: 'Equipo pequeño (≤ 5 lb) · Compresor funciona · Eq. recup. EL/DESPUÉS 15 nov 1993',
      },
      choices: [
        SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_workingCompressor,
        SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_nonWorkingCompressor,
        '10 in Hg',
        '25 mm Hg abs',
      ],
      correctAnswer:
        SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_workingCompressor,
      citation: '40 CFR § 82.156(b)',
    },
    {
      id: 't1-small-nonworking',
      prompt: {
        en: 'Small appliance (≤ 5 lb) · NON-working compressor · Recovery eq. ON/AFTER Nov 15, 1993',
        es: 'Equipo pequeño (≤ 5 lb) · Compresor NO funciona · Eq. recup. EL/DESPUÉS 15 nov 1993',
      },
      choices: [
        SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_workingCompressor,
        SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_nonWorkingCompressor,
        '15 in Hg',
        '0 in Hg',
      ],
      correctAnswer:
        SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_nonWorkingCompressor,
      citation: '40 CFR § 82.156(b)',
    },
  );

  return scenarios;
}

export function pickNextTable1Scenario(
  scenarios: readonly Table1Scenario[],
  excludeId?: string,
  rng: () => number = Math.random,
): Table1Scenario {
  const pool =
    excludeId && scenarios.length > 1
      ? scenarios.filter((s) => s.id !== excludeId)
      : scenarios;
  const idx = Math.floor(rng() * pool.length);
  return pool[idx] ?? scenarios[0]!;
}

export { ALL_TABLE1_ANSWERS };
