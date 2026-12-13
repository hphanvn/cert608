import type { Locale } from '@/types/exam';

export interface Myth2027Card {
  id: string;
  myth: Record<Locale, string>;
  truth: Record<Locale, string>;
  citation: string;
  citationUrl: string;
}

export const MYTHS_2027_CARDS: readonly Myth2027Card[] = [
  {
    id: 'myth-01',
    myth: {
      en: 'Myth: "The Nov 15, 1993 date in Table 1 is when the air conditioner or fridge was manufactured."',
      es: 'Mito: "La fecha del 15 de nov. de 1993 en la Tabla 1 es cuando se fabricó el aire o refrigerador."',
    },
    truth: {
      en: '2027 Rule: It ALWAYS refers to when the recovery or recycling machine was manufactured, never the appliance.',
      es: 'Regla 2027: SIEMPRE se refiere a cuándo se fabricó la máquina de recuperación o reciclaje, nunca al equipo.',
    },
    citation: '40 CFR § 82.156(b)',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156',
  },
  {
    id: 'myth-02',
    myth: {
      en: 'Myth: "The 15 lb HFC leak-repair rule (AIM Act § 84.106) replaces the 50 lb rule on the Section 608 exam."',
      es: 'Mito: "La regla AIM Act de 15 lb (§ 84.106) reemplaza la regla de 50 lb en el examen Sección 608."',
    },
    truth: {
      en: '2027 Rule: The Section 608 exam tests 40 CFR § 82.157 (≥ 50 lb ODS). The 15 lb HFC rule (§ 84.106) is a real 2026 field rule, not on the 608 exam.',
      es: 'Regla 2027: El examen 608 evalúa 40 CFR § 82.157 (≥ 50 lb ODS). La regla HFC de 15 lb (§ 84.106) es regla de campo 2026, no del examen.',
    },
    citation: '40 CFR § 82.157 & § 84.106',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106',
  },
  {
    id: 'myth-03',
    myth: {
      en: 'Myth: "My old Quizlet deck says commercial refrigeration leak trigger is 35% and comfort cooling is 15%."',
      es: 'Mito: "Las guías viejas dicen que el umbral de fuga comercial es 35% y confort es 15%."',
    },
    truth: {
      en: '2027 Rule: Current § 82.157 triggers are 10% comfort cooling, 20% commercial refrigeration, and 30% IPR.',
      es: 'Regla 2027: Los umbrales vigentes en § 82.157 son 10% confort, 20% refrigeración comercial y 30% procesos industriales.',
    },
    citation: '40 CFR § 82.157(c)',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.157',
  },
  {
    id: 'myth-04',
    myth: {
      en: 'Myth: "I already have Universal 608, so I have to retest in 2027 for A2L refrigerants."',
      es: 'Mito: "Ya tengo certificación Universal 608, así que debo reexaminarme en 2027 por los A2L."',
    },
    truth: {
      en: '2027 Rule: Section 608 certifications NEVER expire. Existing Universal holders are grandfathered and do not retest.',
      es: 'Regla 2027: Las certificaciones Sección 608 NUNCA vencen. Quienes ya tienen Universal no necesitan reexaminarse.',
    },
    citation: '40 CFR Part 82 Subpart F, Appendix D',
    citationUrl:
      'https://www.epa.gov/section608/section-608-technician-certification-requirements',
  },
  {
    id: 'myth-05',
    myth: {
      en: 'Myth: "A2L refrigerants like R-454B and R-32 are non-flammable like R-410A, so any recovery pump works."',
      es: 'Mito: "Los A2L como R-454B y R-32 no son inflamables como el R-410A, cualquier bomba sirve."',
    },
    truth: {
      en: '2027 Rule: A2L = lower toxicity, lower flammability. Cylinders have left-hand threads + red band; use A2L-rated recovery gear and purge with nitrogen.',
      es: 'Regla 2027: A2L = menor toxicidad, menor inflamabilidad. Cilindros con rosca izquierda + banda roja; use equipo A2L y purgue con nitrógeno.',
    },
    citation: 'EPA Section 608 A2L Guidance',
    citationUrl: 'https://www.epa.gov/section608',
  },
  {
    id: 'myth-06',
    myth: {
      en: 'Myth: "Passing open-book Type I + closed-book Core, II, and III earns Universal."',
      es: 'Mito: "Aprobar Tipo I a libro abierto más Core, II y III a libro cerrado otorga Universal."',
    },
    truth: {
      en: '2027 Rule: Open-book / mail-in Type I (84% pass) NEVER counts toward Universal. All four sections must be closed-book proctored.',
      es: 'Regla 2027: Tipo I a libro abierto/correo (84%) NUNCA cuenta para Universal. Las 4 secciones deben ser supervisadas a libro cerrado.',
    },
    citation: '40 CFR Part 82 Subpart F, Appendix D',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/appendix-Appendix%20D%20to%20Subpart%20F%20of%20Part%2082',
  },
  {
    id: 'myth-07',
    myth: {
      en: 'Myth: "It is illegal in 2026 to install leftover R-410A residential split systems manufactured in 2024."',
      es: 'Mito: "Es ilegal en 2026 instalar sistemas R-410A residenciales sobrantes fabricados en 2024."',
    },
    truth: {
      en: '2027 Field Rule: The May 2026 AIM Act reconsideration removed the installation deadline for systems manufactured/imported before Jan 1, 2025.',
      es: 'Regla de Campo 2027: La reconsideración AIM Act de mayo 2026 eliminó la fecha límite de instalación para equipos fabricados antes del 1 ene 2025.',
    },
    citation: '40 CFR § 84.54',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-84/subpart-C/section-84.106',
  },
  {
    id: 'myth-08',
    myth: {
      en: 'Myth: "Recovered refrigerant can be sold to another contractor after filtering it through two driers."',
      es: 'Mito: "El refrigerante recuperado puede venderse a otro contratista tras pasarlo por dos filtros secadores."',
    },
    truth: {
      en: '2027 Rule: Refrigerant transferred or sold to a NEW owner MUST be reclaimed to AHRI Standard 700 purity by an EPA-certified reclaimer.',
      es: 'Regla 2027: Todo refrigerante transferido o vendido a un NUEVO dueño debe ser reclamado a pureza AHRI Standard 700 por un reclamador certificado.',
    },
    citation: '40 CFR §§ 82.154(d), 82.164',
    citationUrl:
      'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.154',
  },
];
