import type { ExamSection } from '@/types/exam';

export const LAST_VERIFIED = '2026-12-12' as const;

export const ALLOWED_PENALTY_AMOUNTS = [
  '$124,426',
  '$59,114',
  '$472,901',
  '$11,823',
] as const;

export const SECTION_LABELS: Record<ExamSection, string> = {
  core: 'Core',
  type1: 'Type I',
  type2: 'Type II',
  type3: 'Type III',
};

export const SECTION_DESCRIPTIONS: Record<ExamSection, string> = {
  core: 'Ozone & climate science, Clean Air Act, venting, sales, cylinders, safety',
  type1: 'Small appliances (≤ 5 lb, factory-charged, hermetically sealed)',
  type2: 'High-, medium-, and very-high-pressure stationary appliances',
  type3: 'Low-pressure appliances (centrifugal chillers)',
};

export const MANDATORY_DISCLAIMER =
  'Cert608 is an independent study tool. It is not affiliated with, endorsed by, or an official product of the U.S. Environmental Protection Agency (EPA) or any EPA-approved certifying organization.';

export const MANDATORY_DISCLAIMER_ES =
  'Cert608 es una herramienta independiente de estudio. No está afiliada ni respaldada por la Agencia de Protección Ambiental de EE. UU. (EPA) ni por ninguna organización certificadora aprobada por la EPA, y no otorga certificación oficial EPA Sección 608.';

export const FIELD_SAFETY_DISCLAIMER =
  'Study aid only — not field service, engineering, or safety instructions. Always follow equipment manufacturer (OEM) manuals, applicable 40 CFR Part 82/84 regulations, ASHRAE/UL standards, and OSHA/local safety rules when handling refrigerants (including flammable A2L/A3 refrigerants).';

export const FIELD_SAFETY_DISCLAIMER_ES =
  'Solo para estudio — no sustituye manuales de servicio ni instrucciones de seguridad en campo. Siga siempre los manuales del fabricante (OEM), 40 CFR Partes 82/84, normas ASHRAE/UL y reglas de OSHA al manipular refrigerantes (incluidos A2L/A3 inflamables).';

export const DRIVING_SAFETY_WARNING =
  'Safety notice: Start Audio Cram only while safely parked. Never look at, hold, or operate your device while driving, and always obey local hands-free and traffic laws.';

export const DRIVING_SAFETY_WARNING_ES =
  'Aviso de seguridad: Inicia Audio Cram solo cuando estés estacionado. Nunca mires, sostengas ni operes tu dispositivo mientras conduces, y cumple siempre las leyes locales de tránsito y manos libres.';

export const REFUND_POLICY_TEXT =
  'All passes are one-time payments with zero auto-renewal. Because the 14-Day Cram Pass and 90-Day Exam Pass unlock the entire 640+ EN/ES question bank immediately—and you can test 40 questions, the 20-Q diagnostic, cheat sheet, and P-T tool free first—individual passes are non-refundable once unlocked, except for duplicate charges, billing errors, or unresolved technical issues reported within 7 days of purchase. Shop / School Team Pass: full refund within 14 days if no seat codes have been redeemed. Nothing in this policy limits rights you have under applicable law.';

export const REFUND_POLICY_TEXT_ES =
  'Todos los pases son pagos únicos sin renovación automática. Debido a que el Pase Intensivo de 14 Días y el Pase de 90 Días desbloquean de inmediato el banco completo de más de 640 preguntas (EN/ES)—y puedes probar gratis 40 preguntas, el diagnóstico de 20 preguntas, la guía rápida y la tabla P-T antes de comprar—los pases individuales no son reembolsables una vez desbloqueados, salvo por cargos duplicados, errores de facturación o fallas técnicas sin resolver reportadas dentro de los 7 días posteriores a la compra. Pase de Equipo (Taller / Escuela): reembolso completo dentro de 14 días si no se ha canjeado ningún código de asiento. Nada en esta política limita los derechos que tengas conforme a la ley aplicable.';

export const LEGACY_WEEKLY_REFUND_TEXT =
  'Legacy Weekly Cram Pass (no longer sold to new buyers): cancel anytime via Manage Subscription; access continues to the end of the paid week; partial weeks are not refunded.';

export const PASS_DURATIONS_MS = {
  cram14: 14 * 24 * 60 * 60 * 1000,
  pass90: 90 * 24 * 60 * 60 * 1000,
  team15: 365 * 24 * 60 * 60 * 1000,
  dev: 24 * 60 * 60 * 1000,
} as const;

export const PRICING_PLANS = {
  cram14: {
    id: 'cram14' as const,
    name: '14-Day Cram Pass',
    priceDisplay: '$12.99',
    cadenceLabel: 'one-time payment',
    summary:
      'No auto-renewal, ever. Full Pro access for 14 days — built for final-week exam prep.',
  },
  pass90: {
    id: 'pass90' as const,
    name: '90-Day Exam Pass',
    priceDisplay: '$24.99',
    cadenceLabel: 'one-time payment',
    summary:
      'No auto-renewal, ever. Full Pro access for 90 days — costs less than one retest fee.',
  },
  team15: {
    id: 'team15' as const,
    name: 'Shop / School Team Pass',
    priceDisplay: '$199',
    cadenceLabel: 'one-time / 1 year (15 seats)',
    summary:
      'No auto-renewal. 15 redeemable technician seats, cohort invite codes, and Apprentice Readiness Roster.',
  },
  weekly: {
    id: 'weekly' as const,
    legacy: true,
    name: 'Weekly Cram Pass (Legacy)',
    priceDisplay: '$9.99',
    cadenceLabel: 'per week',
    summary:
      'Grandfathered weekly subscription. Manage or cancel anytime from Manage Subscription; access continues until the end of the paid week.',
    checkoutDisclosure:
      'Auto-renews weekly at $9.99 until canceled. Cancel anytime via Manage Subscription; access continues until the end of the paid week.',
  },
} as const;

export interface OfficialSourceLink {
  id: string;
  title: string;
  citation: string;
  url: string;
  summary: string;
}

export const OFFICIAL_SOURCES: readonly OfficialSourceLink[] = [
  {
    id: 'epa-608',
    title: 'EPA Section 608 Stationary Refrigeration Program',
    citation: 'U.S. EPA',
    url: 'https://www.epa.gov/section608',
    summary:
      'Program overview for stationary refrigeration and air-conditioning regulations under Clean Air Act Section 608.',
  },
  {
    id: 'epa-cert',
    title: 'EPA Section 608 Technician Certification Requirements',
    citation: 'U.S. EPA',
    url: 'https://www.epa.gov/section608/section-608-technician-certification-requirements',
    summary:
      'Federal EPA technician certification types, non-expiring credentials, and open-book restriction rules.',
  },
  {
    id: 'ecfr-part82-f',
    title: '40 CFR Part 82, Subpart F — Recycling and Emissions Reduction',
    citation: '40 CFR Part 82, Subpart F',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F',
    summary:
      'Federal Section 608 regulations governing venting prohibitions, evacuation levels, leak repair, technician certification, and reclaimer rules.',
  },
  {
    id: 'ecfr-84-106',
    title: '40 CFR § 84.106 — AIM Act Leak Repair & Maintenance',
    citation: '40 CFR Part 84, Subpart C',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106',
    summary:
      'AIM Act Emissions Reduction & Reclamation (ER&R) rule for HFC and GWP > 53 appliances ≥ 15 lb (effective January 1, 2026).',
  },
  {
    id: 'ecfr-82-152',
    title: '40 CFR § 82.152 — Definitions & Pressure Classifications',
    citation: '40 CFR § 82.152',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152',
    summary:
      'Appliance pressure definitions at 104°F, small appliance definition, apprentice rules, and recovery/reclaim terminology.',
  },
  {
    id: 'ecfr-82-156',
    title: '40 CFR § 82.156 — Proper Evacuation of Refrigerant (Table 1)',
    citation: '40 CFR § 82.156',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156',
    summary:
      'Required evacuation levels (Table 1) and small-appliance recovery efficiency rules based on recovery/recycling equipment manufacture date.',
  },
  {
    id: 'ecfr-82-157',
    title: '40 CFR § 82.157 — Appliance Maintenance & Leak Repair (ODS)',
    citation: '40 CFR § 82.157',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.157',
    summary:
      'Section 608 leak-rate triggers (10% / 20% / 30%), verification tests, repair timelines, and 125% chronic-leaker reporting for ≥ 50 lb ODS systems.',
  },
  {
    id: 'ecfr-82-154-164',
    title: '40 CFR §§ 82.154 & 82.164 — Sales Restrictions & Reclaimers',
    citation: '40 CFR §§ 82.154, 82.164',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.154',
    summary:
      'Venting ban, technician sales restrictions, requirement to reclaim used refrigerant to AHRI Standard 700 before transfer to a new owner.',
  },
  {
    id: 'ecfr-appendix-d',
    title: '40 CFR Part 82, Subpart F, Appendix D — Certification Programs',
    citation: 'Part 82 Subpart F, Appendix D',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/appendix-Appendix%20D%20to%20Subpart%20F%20of%20Part%2082',
    summary:
      'Test structure (25 questions per section), 70% closed-book and 84% mail-in Type I pass marks, and 30-day wallet card issuance.',
  },
  {
    id: 'ecfr-19-4',
    title: '40 CFR § 19.4 — Civil Monetary Penalty Inflation Adjustments',
    citation: '40 CFR § 19.4, Table 1',
    url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-A/part-19/section-19.4',
    summary:
      'Current Clean Air Act § 113 statutory civil monetary penalty maximums ($124,426 judicial; $59,114/$472,901 administrative; $11,823 field citation).',
  },
];

export const PRESSURE_CLASSES = [
  {
    classification: 'Low-pressure',
    thresholdAt104F: '< 45 psia',
    examples: 'R-11, R-123, R-113, R-245fa',
  },
  {
    classification: 'Medium-pressure',
    thresholdAt104F: '45 to 170 psia',
    examples: 'R-114, R-124, R-12, R-134a, R-500',
  },
  {
    classification: 'High-pressure',
    thresholdAt104F: '170 to 355 psia',
    examples: 'R-22, R-407A, R-407C, R-410A, R-502',
  },
  {
    classification: 'Very high-pressure',
    thresholdAt104F: 'Critical temp < 104°F or > 355 psia',
    examples: 'R-13, R-23, R-503, R-508A, R-508B',
  },
] as const;

export const EVACUATION_TABLE_1 = [
  {
    applianceType: 'Very high-pressure',
    beforeNov15_1993: '0 in Hg',
    onOrAfterNov15_1993: '0 in Hg',
  },
  {
    applianceType: 'High-pressure (< 200 lb)',
    beforeNov15_1993: '0 in Hg',
    onOrAfterNov15_1993: '0 in Hg',
  },
  {
    applianceType: 'High-pressure (≥ 200 lb)',
    beforeNov15_1993: '4 in Hg',
    onOrAfterNov15_1993: '10 in Hg',
  },
  {
    applianceType: 'Medium-pressure (< 200 lb)',
    beforeNov15_1993: '4 in Hg',
    onOrAfterNov15_1993: '10 in Hg',
  },
  {
    applianceType: 'Medium-pressure (≥ 200 lb)',
    beforeNov15_1993: '4 in Hg',
    onOrAfterNov15_1993: '15 in Hg',
  },
  {
    applianceType: 'Low-pressure',
    beforeNov15_1993: '25 mm Hg abs',
    onOrAfterNov15_1993: '25 mm Hg abs',
  },
] as const;

export const SMALL_APPLIANCE_EVACUATION = {
  thresholdWeightLb: 5,
  passiveEquipmentMaxChargeLb: 15,
  onOrAfterNov15_1993_workingCompressor: '90% (or 4 in Hg vacuum)',
  onOrAfterNov15_1993_nonWorkingCompressor: '80% (or 4 in Hg vacuum)',
  beforeNov15_1993: '80% (or 4 in Hg vacuum)',
  dateNote:
    'Dates refer to when the recovery or recycling equipment was manufactured — NOT the appliance.',
} as const;

export const LEAK_REPAIR_RULES = {
  section608OdsThresholdLb: 50,
  aimActHfcThresholdLb: 15,
  aimActGwpCutoff: 53,
  aimActEffectiveDate: 'January 1, 2026',
  triggerRates: {
    comfortCoolingPercent: 10,
    commercialRefrigerationPercent: 20,
    industrialProcessPercent: 30,
  },
  timelines: {
    repairDays: 30,
    industrialShutdownRepairDays: 120,
    followUpVerificationDays: 10,
    retrofitPlanDays: 30,
    retrofitCompletionYears: 1,
    chronicLeakPercent: 125,
    chronicLeakReportDeadline: 'March 1 of the following year',
    recordRetentionYears: 3,
  },
  aimActExemptions: [
    'Appliances containing only ozone-depleting substances (ODS)',
    'Residential and light-commercial AC and heat-pump subsector',
    'Road and intermodal container transport refrigeration units (final rule published Dec 9, 2026)',
  ],
} as const;

export const CIVIL_PENALTIES = {
  judicialPerDay: '$124,426',
  administrativePerDay: '$59,114',
  administrativeCap: '$472,901',
  fieldCitationPerDay: '$11,823',
  effectiveBasis: '40 CFR § 19.4 Table 1 (penalties assessed on/after Jan 8, 2025; kept for 2026 per OMB M-26-11)',
} as const;

export const CYLINDER_AND_A2L_RULES = {
  maxLiquidFillPercent: 80,
  dotRequalificationYears: 5,
  dotCitation: '49 CFR § 180.209 (typically hydrostatic test for DOT-4BA/4BW recovery cylinders)',
  reclaimPurityStandard: 'AHRI Standard 700 (40 CFR § 82.154(d), § 82.164)',
  recoveryCylinderColors: 'Gray body with yellow top/shoulder (industry practice, AHRI Guideline K)',
  flammableCylinderMarkings: 'Left-hand (reverse) valve threads and red band/marking (industry practice)',
  chillerMaxLeakTestPsig: 10,
  chillerRuptureDiscPsig: 15,
} as const;

export const EXAM_RULES = {
  questionsPerSection: 25,
  universalQuestions: 100,
  proctoredPassPercent: 70,
  proctoredPassCountOutOf25: 18,
  mailInTypeIPassPercent: 84,
  mailInTypeIPassCountOutOf25: 21,
  apprenticeMaxYears: 2,
  walletCardMaxDays: 30,
  federalTimeLimit: 'No federal time limit (certifying organizations set their own limits)',
  expiration: 'Certifications do not expire',
  openBookRule:
    'Open-book / mail-in tests (Type I, and per EPA guidance Core taken open-book) cannot be used toward Universal certification.',
} as const;
