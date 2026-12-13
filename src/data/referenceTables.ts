import {
  CIVIL_PENALTIES,
  CYLINDER_AND_A2L_RULES,
  EVACUATION_TABLE_1,
  EXAM_RULES,
  LEAK_REPAIR_RULES,
  PRESSURE_CLASSES,
  SMALL_APPLIANCE_EVACUATION,
} from '@/data/regulatoryConstants';

export interface ReferenceCardData {
  id: string;
  title: string;
  citationLabel: string;
  citationUrl: string;
  isFieldRule?: boolean;
  note?: string;
}

export const REFERENCE_DATA = {
  pressureClasses: {
    id: 'pressure-classes',
    title: 'Pressure Classifications at 104°F',
    citationLabel: '40 CFR § 82.152',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152',
    rows: PRESSURE_CLASSES,
    note: 'Type II covers medium-, high-, and very-high-pressure appliances (excluding small appliances and MVACs).',
  },
  evacuationTable: {
    id: 'evacuation-levels',
    title: 'Required Evacuation Levels (Table 1 & Type I)',
    citationLabel: '40 CFR § 82.156(b)',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156',
    tableRows: EVACUATION_TABLE_1,
    smallAppliance: SMALL_APPLIANCE_EVACUATION,
    leakingRule:
      'Leaking components: isolate leaking from non-leaking parts where possible; evacuate non-leaking parts to Table 1 levels; evacuate leaking parts to the lowest level reachable without substantial contamination, never above 0 psig.',
  },
  leakRepairExam: {
    id: 'leak-repair-608',
    title: 'Leak Repair — Section 608 ODS Rule (Exam Scope)',
    citationLabel: '40 CFR § 82.157',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.157',
    threshold: `Full charge ≥ ${LEAK_REPAIR_RULES.section608OdsThresholdLb} lb of Class I or Class II ODS refrigerant`,
    rates: [
      { category: 'Comfort cooling & other covered', rate: `${LEAK_REPAIR_RULES.triggerRates.comfortCoolingPercent}%` },
      { category: 'Commercial refrigeration', rate: `${LEAK_REPAIR_RULES.triggerRates.commercialRefrigerationPercent}%` },
      { category: 'Industrial process refrigeration (IPR)', rate: `${LEAK_REPAIR_RULES.triggerRates.industrialProcessPercent}%` },
    ],
    timelines: LEAK_REPAIR_RULES.timelines,
  },
  leakRepairField: {
    id: 'leak-repair-aim',
    title: 'Leak Repair — AIM Act HFC Rule (Field Rule — Not on Section 608 Exam)',
    citationLabel: '40 CFR § 84.106',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106',
    isFieldRule: true,
    threshold: `Full charge ≥ ${LEAK_REPAIR_RULES.aimActHfcThresholdLb} lb containing an HFC or substitute with GWP > ${LEAK_REPAIR_RULES.aimActGwpCutoff} (from ${LEAK_REPAIR_RULES.aimActEffectiveDate})`,
    exemptions: LEAK_REPAIR_RULES.aimActExemptions,
    aldNote:
      'Automatic leak detection (§ 84.108): commercial refrigeration & IPR ≥ 1,500 lb — new systems at installation; systems installed 2017–2025 by Jan 1, 2027.',
  },
  safetyAndCylinders: {
    id: 'safety-cylinders',
    title: 'A2L / A3 Safety, Cylinders & Reclaim',
    citationLabel: '40 CFR §§ 82.154(d), 82.164; 49 CFR § 180.209',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.154',
    items: [
      {
        label: 'A2L Refrigerants (R-32, R-454B)',
        detail:
          'Lower toxicity, lower flammability. Use A2L-rated recovery/vacuum gear, ventilate workspace, remove ignition sources, purge with nitrogen before brazing.',
      },
      {
        label: 'A3 Refrigerants (R-290, R-600a)',
        detail:
          'Lower toxicity, higher flammability. Strict small charge limits; spark-proof tools; never braze with refrigerant present.',
      },
      {
        label: 'Cylinder Markings (Industry Practice)',
        detail: `${CYLINDER_AND_A2L_RULES.recoveryCylinderColors}. ${CYLINDER_AND_A2L_RULES.flammableCylinderMarkings}.`,
      },
      {
        label: 'Fill Limit & DOT Retest',
        detail: `Never fill recovery cylinders past ${CYLINDER_AND_A2L_RULES.maxLiquidFillPercent}% liquid capacity; DOT requalification every ${CYLINDER_AND_A2L_RULES.dotRequalificationYears} years (${CYLINDER_AND_A2L_RULES.dotCitation}).`,
      },
      {
        label: 'Reclaim Standard',
        detail: `Recovered refrigerant sold to a new owner must be reclaimed by an EPA-certified reclaimer to ${CYLINDER_AND_A2L_RULES.reclaimPurityStandard}.`,
      },
      {
        label: 'Type III Chiller Leak Testing',
        detail: `Pressurize with dry nitrogen (with regulator) — never oxygen/compressed air. Max ${CYLINDER_AND_A2L_RULES.chillerMaxLeakTestPsig} psig (rupture disc typically ${CYLINDER_AND_A2L_RULES.chillerRuptureDiscPsig} psig).`,
      },
    ],
  },
  examRules: {
    id: 'exam-rules',
    title: 'Exam Rules, Passing Marks & Penalties',
    citationLabel: 'Part 82 Subpart F, Appendix D & 40 CFR § 19.4',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/appendix-Appendix%20D%20to%20Subpart%20F%20of%20Part%2082',
    items: [
      {
        label: 'Exam Structure',
        detail: `${EXAM_RULES.questionsPerSection} questions per section (${EXAM_RULES.universalQuestions} Universal). Core is required for any certification; Universal may combine separately passed sections.`,
      },
      {
        label: 'Passing Scores',
        detail: `${EXAM_RULES.proctoredPassPercent}% closed-book proctored (${EXAM_RULES.proctoredPassCountOutOf25}/25). ${EXAM_RULES.mailInTypeIPassPercent}% open-book/mail-in Type I (${EXAM_RULES.mailInTypeIPassCountOutOf25}/25).`,
      },
      {
        label: 'Open-Book Limitation',
        detail: EXAM_RULES.openBookRule,
      },
      {
        label: 'Timing, Validity & Cards',
        detail: `${EXAM_RULES.federalTimeLimit}. ${EXAM_RULES.expiration}. Results and wallet cards within ${EXAM_RULES.walletCardMaxDays} days.`,
      },
      {
        label: 'Civil Monetary Penalties (40 CFR § 19.4)',
        detail: `Judicial max ${CIVIL_PENALTIES.judicialPerDay}/day/violation; Administrative ${CIVIL_PENALTIES.administrativePerDay}/day (${CIVIL_PENALTIES.administrativeCap} cap); Field citation ${CIVIL_PENALTIES.fieldCitationPerDay}/day.`,
      },
    ],
  },
} as const;
