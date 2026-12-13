import {
  CIVIL_PENALTIES,
  CYLINDER_AND_A2L_RULES,
  EXAM_RULES,
  LAST_VERIFIED,
  LEAK_REPAIR_RULES,
  SMALL_APPLIANCE_EVACUATION,
} from '@/data/regulatoryConstants';
import type { ExamSection } from '@/types/exam';

export type GuideEmbedBlock =
  | 'myths2027'
  | 'examRules'
  | 'smallAppliance'
  | 'pressureClasses'
  | 'table1AndLeaks'
  | 'ptChart';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideCitation {
  label: string;
  url: string;
}

export interface SeoGuideDefinition {
  slug: string;
  category: 'exam-sections' | '2027-rules-charts';
  title: string;
  metaTitle: string;
  metaDescription: string;
  ogBadge: string;
  ogStats: readonly [string, string, string];
  readingMinutes: number;
  keywords: string[];
  summary: string;
  keyTakeaways: string[];
  embedBlock: GuideEmbedBlock;
  sectionFilter?: ExamSection;
  onlyA2L?: boolean;
  sections: GuideSection[];
  faqs: GuideFaq[];
  citations: GuideCitation[];
  relatedSlugs: string[];
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
}

export const SEO_GUIDES: readonly SeoGuideDefinition[] = [
  {
    slug: 'epa-608-2027-a2l-exam-changes',
    category: '2027-rules-charts',
    title: '2027 EPA 608 Exam Changes: A2L & A3 Refrigerants Guide',
    metaTitle: '2027 EPA 608 Exam Changes: A2L & A3 Guide',
    metaDescription:
      'What changes on the revised Jan 1, 2027 EPA Section 608 exam: A2L/A3 safety (R-454B, R-32, R-290), left-hand cylinder valves, 4 sections, and existing card rules.',
    ogBadge: '2027 Exam Update · A2L & A3',
    ogStats: ['4 Sections · 70% Pass', 'A2L / A3 Safety', 'Free 20-Q Diagnostic'],
    readingMinutes: 6,
    keywords: [
      'EPA 608 2027 exam changes',
      'EPA 608 A2L questions',
      'R-454B EPA 608',
      'EPA 608 revised test bank 2027',
    ],
    summary:
      'Starting January 1, 2027, certifying organizations transition to the revised EPA Section 608 question bank adding A2L (lower flammability) and A3 refrigerant safety. Here is what changes—and what stays the same.',
    keyTakeaways: [
      'Exam format stays 25 questions per section (100 for Universal) with a 70% (18/25) closed-book pass mark.',
      'Existing EPA 608 cards do not expire and do not require retesting for 2027 A2L updates.',
      'New questions focus on A2L (R-32, R-454B) and A3 (R-290, R-600a) classification, A2L-rated recovery equipment, left-hand cylinder threads, and red band markings.',
      'AIM Act § 84.106 (15 lb HFC leak repair) is a real 2026 field rule, while the Section 608 exam still tests 40 CFR § 82.157 (50 lb ODS).',
    ],
    embedBlock: 'myths2027',
    onlyA2L: true,
    sections: [
      {
        heading: 'What the Revised 2027 Question Bank Adds',
        paragraphs: [
          'As residential and commercial equipment transitions to low-GWP mildly flammable A2L refrigerants like R-454B and R-32, technicians taking the EPA Section 608 exam on or after January 1, 2027 are tested on safe handling, recovery, and cylinder identification for A2L and A3 refrigerants.',
          'You should know ASHRAE Standard 34 safety groups: A1 (no flame propagation, e.g., R-410A, R-134a), A2L (lower toxicity, lower flammability, e.g., R-32, R-454B), and A3 (lower toxicity, higher flammability, e.g., R-290, R-600a).',
        ],
        bullets: [
          'Flammable refrigerant cylinders use left-hand (reverse) valve threads and a red band or marking (industry practice).',
          'Recovery cylinders remain gray body with a yellow top/shoulder, never filled past 80% liquid capacity, and DOT-requalified every 5 years.',
          'Always use A2L-rated recovery machines and vacuum pumps, eliminate ignition sources, ventilate the workspace, and purge with dry nitrogen before brazing.',
        ],
      },
      {
        heading: 'Why Old 2016–2018 Study Sheets Cause Retests',
        paragraphs: [
          'Many free flashcards still circulate superseded leak-rate triggers (15% and 35%) or misread Table 1 dates. Under current 40 CFR § 82.157, the trigger rates are 10% for comfort cooling, 20% for commercial refrigeration, and 30% for industrial process refrigeration (IPR).',
          'Cert608 also separates exam-scope rules (40 CFR Part 82 Subpart F) from 2026 field-scope AIM Act rules (40 CFR Part 84 Subpart C) so you never confuse a field compliance rule with a Section 608 test question.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do I need to retake my EPA 608 Universal card in 2027 for A2L?',
        answer:
          'No. Under 40 CFR Part 82 Subpart F Appendix D, EPA Section 608 technician certifications do not expire. Technicians who already hold Universal or section certifications remain certified without retesting.',
      },
      {
        question: 'Is the 15 lb AIM Act HFC leak-repair rule on the 2027 EPA 608 exam?',
        answer:
          'The 15 lb HFC rule (40 CFR § 84.106) is a current federal field compliance rule effective January 1, 2026, not part of the Section 608 exam bank, which tests 40 CFR § 82.157 (50 lb or more of ODS refrigerant).',
      },
      {
        question: 'What is the passing score on the 2027 EPA 608 exam?',
        answer:
          `Closed-book proctored sections require ${EXAM_RULES.proctoredPassPercent}% (${EXAM_RULES.proctoredPassCountOutOf25} out of ${EXAM_RULES.questionsPerSection} questions) per section. Open-book/mail-in Type I requires ${EXAM_RULES.mailInTypeIPassPercent}% (${EXAM_RULES.mailInTypeIPassCountOutOf25}/25) and cannot count toward Universal.`,
      },
      {
        question: 'How much are Clean Air Act Section 608 civil penalties?',
        answer:
          `Per 40 CFR § 19.4 (${LAST_VERIFIED}), statutory maximums are ${CIVIL_PENALTIES.judicialPerDay}/day for judicial actions, ${CIVIL_PENALTIES.administrativePerDay}/day (up to ${CIVIL_PENALTIES.administrativeCap} cap) for administrative actions, and ${CIVIL_PENALTIES.fieldCitationPerDay}/day for field citations.`,
      },
    ],
    citations: [
      { label: 'EPA Section 608 Program Overview', url: 'https://www.epa.gov/section608' },
      { label: 'EPA Technician Certification Requirements', url: 'https://www.epa.gov/section608/section-608-technician-certification-requirements' },
      { label: '40 CFR Part 82, Subpart F (eCFR)', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F' },
      { label: '40 CFR § 84.106 AIM Act Leak Repair', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106' },
    ],
    relatedSlugs: [
      'epa-608-core-study-guide',
      'epa-608-evacuation-table-1-leak-rates',
      'refrigerant-pt-chart-r454b-r32-r410a',
    ],
    primaryCta: { label: 'Take Free 20-Q 2027 Diagnostic', href: '/exam?mode=diagnostic' },
    secondaryCta: { label: 'Open Printable 608 Cheat Sheet', href: '/reference' },
  },
  {
    slug: 'epa-608-core-study-guide',
    category: 'exam-sections',
    title: 'EPA 608 Core Study Guide & Free Practice Questions (2027)',
    metaTitle: 'EPA 608 Core Study Guide & Practice Questions',
    metaDescription:
      'Master EPA 608 Core: ozone depletion, Clean Air Act § 608 venting ban, sales restrictions, AHRI 700 reclaim, A2L safety, and civil penalties.',
    ogBadge: 'Section 1 · Mandatory Core',
    ogStats: ['25 Exam Qs · 18/25 Pass', 'Required for Any Type', 'EN & ES Practice'],
    readingMinutes: 5,
    keywords: [
      'EPA 608 Core study guide',
      'EPA 608 Core practice test',
      'Clean Air Act Section 608 Core',
      'AHRI 700 reclaim standard',
    ],
    summary:
      'Core is mandatory for every EPA Section 608 credential. Even if you pass Type I, Type II, or Type III, you do not earn certification unless Core reaches at least 70% (18/25).',
    keyTakeaways: [
      'Core covers ozone science, Clean Air Act § 608 venting prohibition, sales restrictions, recovery/reclaim rules, cylinder safety, and A2L/A3 basics.',
      'Reclaimed refrigerant transferred to a new owner must meet AHRI Standard 700 purity (40 CFR §§ 82.154(d), 82.164).',
      'De minimis releases during good-faith recovery/service are exempt from the venting ban, but intentional venting of ODS or substitutes is illegal.',
      'Apprentices may work without certification for up to 2 years only under direct supervision of a certified technician (40 CFR § 82.152).',
    ],
    embedBlock: 'examRules',
    sectionFilter: 'core',
    sections: [
      {
        heading: 'High-Yield Core Topics Tested Every Exam',
        paragraphs: [
          'Core questions test why regulations exist and how technicians handle refrigerants across all equipment types. Expect questions on stratospheric ozone depletion (chlorine radicals from CFCs/HCFCs breaking down O3), ODP vs. GWP, and the three Rs: Recover, Recycle, and Reclaim.',
          'Know the exact boundary between recycling (cleaning for reuse by the same owner, or same-ownership appliances) and reclaiming (reprocessing by an EPA-certified reclaimer to AHRI Standard 700 purity before sale/transfer to a new owner).',
        ],
        bullets: [
          'Sales restriction: Only certified technicians (or employers of certified technicians with verification) may purchase regulated refrigerants in containers < 20 lb or bulk, with narrow small-can MVAC exceptions.',
          'Never use oxygen or compressed air to leak-test or pressurize a refrigeration system — use dry nitrogen with a pressure regulator.',
          'Never mix different refrigerants in a single recovery cylinder; mixed refrigerant often cannot be reclaimed and must be destroyed at high cost.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I earn Type II or Type I if I fail Core?',
        answer:
          'No. Core is a prerequisite for all EPA 608 technician certifications. You must score at least 70% (18/25) on Core plus 70% on any Type section to earn that certification.',
      },
      {
        question: 'What purity standard must reclaimed refrigerant meet?',
        answer:
          `Under 40 CFR §§ 82.154(d) and 82.164, used refrigerant sold or transferred to a new owner must be reclaimed by an EPA-certified reclaimer to ${CYLINDER_AND_A2L_RULES.reclaimPurityStandard}.`,
      },
      {
        question: 'How long can an uncertified apprentice handle refrigerants?',
        answer:
          `Under 40 CFR § 82.152, an apprentice may perform maintenance, service, or repair for up to ${EXAM_RULES.apprenticeMaxYears} years while actively enrolled or employed under the direct supervision of a certified technician.`,
      },
    ],
    citations: [
      { label: '40 CFR § 82.154 Prohibitions & Sales', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.154' },
      { label: 'Part 82 Subpart F, Appendix D', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/appendix-Appendix%20D%20to%20Subpart%20F%20of%20Part%2082' },
      { label: '40 CFR § 19.4 Civil Penalties', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-A/part-19/section-19.4' },
    ],
    relatedSlugs: [
      'epa-608-2027-a2l-exam-changes',
      'epa-608-type-1-study-guide',
      'epa-608-type-2-study-guide',
    ],
    primaryCta: { label: 'Practice Core Questions Free', href: '/study?section=core' },
    secondaryCta: { label: 'Start 20-Q Diagnostic', href: '/exam?mode=diagnostic' },
  },
  {
    slug: 'epa-608-type-1-study-guide',
    category: 'exam-sections',
    title: 'EPA 608 Type I Study Guide & Practice Questions (Small Appliances)',
    metaTitle: 'EPA 608 Type I Study Guide: Small Appliances',
    metaDescription:
      'Everything tested on EPA 608 Type I: ≤ 5 lb factory-charged appliances, 80% vs 90% recovery, 4 in Hg vacuum, passive recovery, and 84% mail-in rule.',
    ogBadge: 'Section 2 · Type I (≤ 5 lb)',
    ogStats: ['≤ 5 lb Hermetic', '90% / 80% or 4 in Hg', '84% Mail-In Rule'],
    readingMinutes: 5,
    keywords: [
      'EPA 608 Type 1 study guide',
      'EPA 608 small appliance recovery',
      'Type I 90% 80% 4 inches Hg',
      'open book Type 1 Universal rule',
    ],
    summary:
      'Type I covers small appliances: products manufactured, charged, and hermetically sealed in a factory with 5 pounds or less of refrigerant (such as household refrigerators, window ACs, and vending machines).',
    keyTakeaways: [
      'Small appliance = factory-charged, hermetically sealed, ≤ 5 lb full charge (40 CFR § 82.152).',
      'Recovery equipment made on/after Nov 15, 1993: recover 90% with a working compressor, 80% with a non-working compressor, or evacuate to 4 in Hg vacuum.',
      'Passive (system-dependent) recovery is allowed only for small appliances and systems with ≤ 15 lb full charge.',
      'Open-book / mail-in Type I requires 84% (21/25) and can NEVER be combined toward Universal certification.',
    ],
    embedBlock: 'smallAppliance',
    sectionFilter: 'type1',
    sections: [
      {
        heading: 'Type I Recovery Rules & Equipment Dates',
        paragraphs: [
          'The single most missed detail on Type I is what the November 15, 1993 date refers to. It ALWAYS refers to the manufacture date of the recovery or recycling equipment — never the age of the refrigerator or window AC.',
          'Before using passive (system-dependent) recovery on a small appliance with a non-operating compressor, technicians may need to pierce both high and low sides or use a self-contained active recovery unit to reach the required 80% or 4 in Hg.',
        ],
        bullets: [
          'A3 hydrocarbons (R-290, R-600a) are increasingly common in commercial reach-ins and domestic refrigerators — always check the nameplate before recovery.',
          'Type I does NOT cover motor vehicle air conditioners (MVACs), which fall under EPA Section 609.',
        ],
      },
    ],
    faqs: [
      {
        question: 'If I pass open-book Type I (84%) and closed-book Core, II, and III, do I get Universal?',
        answer:
          'No. Per 40 CFR Part 82 Subpart F Appendix D and EPA guidance, open-book/mail-in Type I (or Core taken open-book) cannot count toward Universal certification. All four sections must be closed-book proctored.',
      },
      {
        question: 'What is the maximum charge for system-dependent (passive) recovery?',
        answer:
          `System-dependent recovery equipment may not be used on appliances with a full charge over ${SMALL_APPLIANCE_EVACUATION.passiveEquipmentMaxChargeLb} lb unless permanently attached as a pump-out unit.`,
      },
      {
        question: 'What if a small appliance compressor is dead and my recovery unit was made in 2020?',
        answer:
          'With recovery equipment manufactured on or after November 15, 1993 and a non-operating compressor, you must recover at least 80% of the refrigerant or evacuate to 4 inches of Hg vacuum.',
      },
    ],
    citations: [
      { label: '40 CFR § 82.156(b) Small Appliance Recovery', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156' },
      { label: '40 CFR § 82.152 Small Appliance Definition', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152' },
    ],
    relatedSlugs: [
      'epa-608-core-study-guide',
      'epa-608-evacuation-table-1-leak-rates',
      'epa-608-2027-a2l-exam-changes',
    ],
    primaryCta: { label: 'Practice Type I Questions Free', href: '/study?section=type1' },
    secondaryCta: { label: 'Drill Table 1 Vacuum Speed', href: '/drills?tab=table1' },
  },
  {
    slug: 'epa-608-type-2-study-guide',
    category: 'exam-sections',
    title: 'EPA 608 Type II Study Guide & Practice Questions (High-Pressure)',
    metaTitle: 'EPA 608 Type II Study Guide: High-Pressure',
    metaDescription:
      'Pass EPA 608 Type II: medium-, high-, and very-high-pressure classes at 104°F, Table 1 0/10/15 in Hg levels, ≥ 50 lb leak-repair rates, and R-454B/R-410A.',
    ogBadge: 'Section 3 · Type II',
    ogStats: ['45–355+ psia @ 104°F', '0 / 10 / 15 in Hg', '10% / 20% / 30% Leaks'],
    readingMinutes: 6,
    keywords: [
      'EPA 608 Type 2 study guide',
      'EPA 608 Type 2 practice questions',
      'Table 1 10 in Hg 15 in Hg',
      'Section 608 leak repair 10 20 30 percent',
    ],
    summary:
      'Type II is the largest technical section for residential and commercial HVAC technicians. It covers medium-, high-, and very-high-pressure stationary appliances (except small appliances and MVACs).',
    keyTakeaways: [
      'At 104°F: Medium-pressure = 45–170 psia (R-134a, R-12); High-pressure = 170–355 psia (R-22, R-410A, R-407C); Very high-pressure = critical temp < 104°F or > 355 psia.',
      'Memorize the 200 lb charge cutoff in Table 1: High-pressure < 200 lb = 0 in Hg; High-pressure ≥ 200 lb = 10 in Hg; Medium-pressure < 200 lb = 10 in Hg; Medium-pressure ≥ 200 lb = 15 in Hg (for recovery units made ≥ 11/15/93).',
      'Section 608 ODS leak repair (≥ 50 lb): 10% comfort cooling, 20% commercial refrigeration, 30% IPR — repair within 30 days (120 days if IPR shutdown required) and verify within 10 days.',
      'Never energize a hermetic compressor while it is under a deep vacuum (risk of internal motor-winding arc).',
    ],
    embedBlock: 'pressureClasses',
    sectionFilter: 'type2',
    sections: [
      {
        heading: 'How Type II Tests Table 1 & Major Repairs',
        paragraphs: [
          'Type II questions frequently ask whether a service procedure counts as a "major" maintenance, service, or repair (replacing a compressor, condenser, evaporator, or auxiliary heat exchanger) versus a minor repair.',
          'When isolating a parallel compressor rack or large system, evacuate the isolated section to the full Table 1 level for the entire appliance charge unless the isolated component can be isolated cleanly and meets the leaking-component exception.',
        ],
        bullets: [
          'Liquid recovery first, vapor recovery second: speeds up recovery on large split systems and rooftops.',
          'For zeotropic blends (R-407C, R-454B), always charge from the liquid port to prevent fractionation.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is the Table 1 evacuation level for a 250 lb R-410A rooftop unit?',
        answer:
          'R-410A is a high-pressure refrigerant (170–355 psia at 104°F). Because the charge is ≥ 200 lb, a recovery unit manufactured on/after Nov 15, 1993 must evacuate to 10 inches of Hg vacuum.',
      },
      {
        question: 'What is the chronic leaker reporting threshold under 40 CFR § 82.157?',
        answer:
          `Covered appliances that leak ${LEAK_REPAIR_RULES.timelines.chronicLeakPercent}% or more of their full charge in a calendar year must be reported to the EPA by ${LEAK_REPAIR_RULES.timelines.chronicLeakReportDeadline}.`,
      },
      {
        question: 'Are R-32 and R-454B covered in Type II?',
        answer:
          'Yes. Both R-32 and R-454B are high-pressure A2L refrigerants used in residential and light-commercial AC and heat pumps, making Type II + Core essential for 2027 service.',
      },
    ],
    citations: [
      { label: '40 CFR § 82.152 Pressure Classifications', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152' },
      { label: '40 CFR § 82.156 Table 1 Evacuation', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156' },
      { label: '40 CFR § 82.157 ODS Leak Repair', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.157' },
    ],
    relatedSlugs: [
      'epa-608-evacuation-table-1-leak-rates',
      'refrigerant-pt-chart-r454b-r32-r410a',
      'epa-608-type-3-study-guide',
    ],
    primaryCta: { label: 'Practice Type II Questions Free', href: '/study?section=type2' },
    secondaryCta: { label: 'Open P-T Gauge Tool', href: '/drills?tab=pt' },
  },
  {
    slug: 'epa-608-type-3-study-guide',
    category: 'exam-sections',
    title: 'EPA 608 Type III Study Guide & Practice Questions (Low-Pressure Chillers)',
    metaTitle: 'EPA 608 Type III Study Guide: Chillers',
    metaDescription:
      'Pass EPA 608 Type III: low-pressure centrifugal chillers (< 45 psia at 104°F, R-11, R-123), 25 mm Hg absolute vacuum, 10 psig leak test, and purge units.',
    ogBadge: 'Section 4 · Type III Chillers',
    ogStats: ['< 45 psia @ 104°F', '25 mm Hg Absolute', '10 psig Max Leak Test'],
    readingMinutes: 5,
    keywords: [
      'EPA 608 Type 3 study guide',
      'low pressure chiller EPA 608',
      '25 mm Hg absolute Type III',
      'R-123 centrifugal chiller',
    ],
    summary:
      'Type III covers low-pressure appliances (typically centrifugal chillers) using refrigerants with a liquid phase pressure below 45 psia at 104°F, such as R-11, R-123, R-113, and R-245fa.',
    keyTakeaways: [
      'Low-pressure refrigerants operate in a vacuum below ~98°F, so leaks draw air and moisture INWARD rather than blowing refrigerant out.',
      'Required evacuation level for all low-pressure appliances: 25 mm Hg absolute (regardless of recovery unit manufacture date).',
      'Never exceed 10 psig when pressure-testing a low-pressure chiller for leaks (rupture discs typically relieve at 15 psig).',
      'Always circulate water through evaporator and condenser tubes during recovery/charging to prevent tube freeze-up when pressure drops.',
    ],
    embedBlock: 'pressureClasses',
    sectionFilter: 'type3',
    sections: [
      {
        heading: 'Chiller Recovery Sequence & Purge Units',
        paragraphs: [
          'Recovering a low-pressure centrifugal chiller requires removing liquid first (using gravity or a liquid transfer pump) before switching to vapor recovery down to 25 mm Hg absolute. Always wait a few minutes after reaching 25 mm Hg absolute to verify pressure does not rebound above the target due to trapped refrigerant in oil.',
          'Because air and moisture infiltrate during normal vacuum operation, low-pressure chillers use a high-efficiency purge unit (typically at the top of the condenser) to vent non-condensables while condensing and returning refrigerant.',
        ],
        bullets: [
          'Excessive purge-unit run time or high condenser head pressure indicates an air leak into the chiller.',
          'To open a chiller for non-major repair without evacuating to 25 mm Hg absolute, pressurize with controlled hot water or heater blankets slightly above 0 psig—never higher than 10 psig.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why is Type III measured in mm Hg absolute instead of inches of Hg vacuum?',
        answer:
          '25 mm Hg absolute (~29 inches Hg vacuum at sea level) is an absolute pressure standard independent of local barometric pressure, ensuring deep, uniform evacuation on large low-pressure chillers.',
      },
      {
        question: 'What is the maximum leak-test pressure for a low-pressure centrifugal chiller?',
        answer:
          `Do not exceed ${CYLINDER_AND_A2L_RULES.chillerMaxLeakTestPsig} psig with regulated dry nitrogen, because the chiller rupture disc is typically set to burst at ${CYLINDER_AND_A2L_RULES.chillerRuptureDiscPsig} psig.`,
      },
      {
        question: 'Why must chiller water pumps run while charging or recovering?',
        answer:
          'As refrigerant boils off under vacuum, evaporator temperature drops below 32°F. Circulating water through the tubes prevents water from freezing and bursting the heat-exchanger tubes.',
      },
    ],
    citations: [
      { label: '40 CFR § 82.152 Low-Pressure Definition', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152' },
      { label: '40 CFR § 82.156(b) Table 1 (25 mm Hg)', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156' },
    ],
    relatedSlugs: [
      'epa-608-evacuation-table-1-leak-rates',
      'epa-608-type-2-study-guide',
      'epa-608-core-study-guide',
    ],
    primaryCta: { label: 'Practice Type III Questions Free', href: '/study?section=type3' },
    secondaryCta: { label: 'Drill Table 1 Vacuum Speed', href: '/drills?tab=table1' },
  },
  {
    slug: 'epa-608-evacuation-table-1-leak-rates',
    category: '2027-rules-charts',
    title: 'EPA 608 Evacuation Levels (Table 1) & Leak-Rate Chart',
    metaTitle: 'EPA 608 Table 1 Evacuation & Leak-Rate Chart',
    metaDescription:
      'Complete 40 CFR § 82.156 Table 1 evacuation levels (0, 4, 10, 15 in Hg & 25 mm Hg abs) plus Section 608 (50 lb ODS) vs AIM Act (15 lb HFC) leak-repair thresholds.',
    ogBadge: 'Cheat Sheet · 40 CFR §§ 82.156 & 82.157',
    ogStats: ['Table 1 Vacuum Levels', '10% / 20% / 30% Leaks', '30d Repair · 10d Verify'],
    readingMinutes: 5,
    keywords: [
      'EPA 608 Table 1 evacuation levels',
      'EPA 608 leak rate 10 20 30',
      '40 CFR 82.156 Table 1',
      'AIM Act 15 lb leak repair 84.106',
    ],
    summary:
      'Two tables decide more points on EPA 608 Type II and Type III than almost any other topic: 40 CFR § 82.156 Table 1 evacuation levels and § 82.157 leak-rate thresholds.',
    keyTakeaways: [
      'Table 1 dates (Nov 15, 1993) refer to when the recovery/recycling equipment was manufactured, NOT the appliance.',
      'Only three vacuum numbers appear for modern (≥ 11/15/93) units: 0 in Hg, 10 in Hg, 15 in Hg, plus 25 mm Hg absolute for low-pressure chillers.',
      'Exam leak-repair triggers (§ 82.157, ≥ 50 lb ODS): 10% comfort cooling, 20% commercial refrigeration, 30% IPR.',
      'Field leak-repair rule (§ 84.106, ≥ 15 lb HFC or GWP > 53) uses the same 10%/20%/30% rates and 30/120-day deadlines, but is a field rule — not on the 608 exam.',
    ],
    embedBlock: 'table1AndLeaks',
    sections: [
      {
        heading: '3-Second Trick to Never Miss Table 1',
        paragraphs: [
          'For recovery machines manufactured on or after November 15, 1993: Very High-Pressure and High-Pressure under 200 lb are always 0 in Hg. Medium-Pressure under 200 lb and High-Pressure 200 lb or more are both 10 in Hg. Medium-Pressure 200 lb or more is 15 in Hg. Low-Pressure is always 25 mm Hg absolute.',
          'For leaking components where evacuating to Table 1 would pull air and contaminate the recovered refrigerant, isolate the leak if possible and evacuate the leaking portion to the lowest level reachable without substantial contamination, never above 0 psig.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does November 15, 1993 refer to the AC unit or the recovery machine?',
        answer:
          'It ALWAYS refers to the manufacture date of the recovery or recycling equipment, never the appliance being serviced (40 CFR § 82.156(b)).',
      },
      {
        question: 'How many days do you have to repair a leak and complete follow-up verification?',
        answer:
          `Technicians/owners have ${LEAK_REPAIR_RULES.timelines.repairDays} days to repair the leak (${LEAK_REPAIR_RULES.timelines.industrialShutdownRepairDays} days if an industrial process shutdown is required) and must complete follow-up verification within ${LEAK_REPAIR_RULES.timelines.followUpVerificationDays} days of repair.`,
      },
      {
        question: 'Which appliances are exempt from the 2026 AIM Act 15 lb leak-repair rule (§ 84.106)?',
        answer:
          'ODS-only appliances, the residential and light-commercial AC and heat-pump subsector, and road/intermodal container transport refrigeration units (final rule published Dec 9, 2026) are exempt from § 84.106.',
      },
    ],
    citations: [
      { label: '40 CFR § 82.156 Table 1', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156' },
      { label: '40 CFR § 82.157 Leak Repair (ODS)', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.157' },
      { label: '40 CFR § 84.106 AIM Act Leak Repair', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106' },
    ],
    relatedSlugs: [
      'epa-608-type-2-study-guide',
      'epa-608-type-3-study-guide',
      'epa-608-2027-a2l-exam-changes',
    ],
    primaryCta: { label: 'Play Table 1 Speed Drill', href: '/drills?tab=table1' },
    secondaryCta: { label: 'Print Full 608 Cheat Sheet', href: '/reference' },
  },
  {
    slug: 'refrigerant-pt-chart-r454b-r32-r410a',
    category: '2027-rules-charts',
    title: 'HVAC Refrigerant P-T Chart: R-454B, R-32, R-410A, R-22 & More',
    metaTitle: 'Refrigerant P-T Chart: R-454B, R-32, R-410A',
    metaDescription:
      'Saturation pressure-temperature (P-T) reference chart for R-454B, R-32, R-410A, R-22, R-134a, R-407C, R-123, and R-290, plus non-condensables & glide rules.',
    ogBadge: 'Field & Exam P-T Chart',
    ogStats: ['8 Refrigerants', 'Bubble vs Dew Glide', 'Non-Condensables Check'],
    readingMinutes: 5,
    keywords: [
      'R-454B PT chart',
      'R-32 PT chart',
      'refrigerant pressure temperature chart',
      'non condensables PT chart check',
    ],
    summary:
      'Compare saturation pressures from 0°F to 120°F across legacy and 2027 A2L/A3 refrigerants—and learn how to spot non-condensables in a recovery cylinder on exam day.',
    keyTakeaways: [
      'If a recovery tank sitting at ambient temperature reads noticeably higher than its pure P-T saturation pressure, non-condensables (air/nitrogen) are likely trapped inside.',
      'For zeotropic blends with temperature glide (R-407C, R-454B), use Dew point for evaporator superheat and Bubble point for condenser subcooling.',
      'At 104°F (40°C), R-454B (~312.8 psig bubble) and R-32 (~340.3 psig) both fall in the High-Pressure class (170–355 psia).',
      'R-123 remains in a vacuum below ~98°F (-16.8 in Hg at 60°F), which is why Type III chillers draw air inward when idle.',
    ],
    embedBlock: 'ptChart',
    sections: [
      {
        heading: 'How EPA 608 Tests P-T Charts',
        paragraphs: [
          'The EPA 608 exam tests two practical P-T skills: (1) checking an idle recovery cylinder against ambient room temperature to detect trapped air or nitrogen, and (2) knowing which saturation curve to use on blended refrigerants.',
          'Use our interactive P-T Gauge Tool inside Cert608 to slide any temperature from 0°F to 120°F and test yourself on live field scenarios.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do you check for non-condensables in a recovery cylinder?',
        answer:
          'Let the cylinder stabilize at ambient room temperature, measure the ambient temperature and tank pressure, and compare against a P-T chart for that refrigerant. A reading significantly higher than saturation indicates trapped air or nitrogen.',
      },
      {
        question: 'Does R-454B have temperature glide?',
        answer:
          'Yes, R-454B is an A2L zeotropic blend with slight temperature glide (roughly 2–3°F). Charge it as a liquid so component ratios remain accurate.',
      },
      {
        question: 'Which curve do you read for superheat on R-407C?',
        answer:
          'Use the Dew point (vapor) saturation curve for evaporator superheat, and the Bubble point (liquid) curve for condenser subcooling.',
      },
    ],
    citations: [
      { label: '40 CFR § 82.152 Pressure Classes at 104°F', url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.152' },
      { label: 'EPA Section 608 Program', url: 'https://www.epa.gov/section608' },
    ],
    relatedSlugs: [
      'epa-608-2027-a2l-exam-changes',
      'epa-608-type-2-study-guide',
      'epa-608-evacuation-table-1-leak-rates',
    ],
    primaryCta: { label: 'Open Interactive P-T Gauge Tool', href: '/drills?tab=pt' },
    secondaryCta: { label: 'Start Free 20-Q Diagnostic', href: '/exam?mode=diagnostic' },
  },
];

export const SEO_GUIDE_SLUGS = SEO_GUIDES.map((g) => g.slug);

export function getSeoGuideBySlug(slug: string): SeoGuideDefinition | undefined {
  return SEO_GUIDES.find((g) => g.slug === slug);
}
