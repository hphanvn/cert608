import type { Locale } from '@/types/exam';

export type PtRefrigerantId =
  | 'R-410A'
  | 'R-22'
  | 'R-134a'
  | 'R-407C'
  | 'R-454B'
  | 'R-32'
  | 'R-123'
  | 'R-290';

export interface PtPoint {
  tempF: number;
  /** Bubble/liquid saturation pressure in psig (negative values = in Hg vacuum) */
  bubblePsig: number;
  /** Dew/vapor saturation pressure in psig (differs from bubble for zeotropic blends) */
  dewPsig: number;
}

export interface PtRefrigerantSpec {
  id: PtRefrigerantId;
  ashraeClass: 'A1' | 'A2L' | 'A3' | 'B1';
  pressureClass104F: 'Low' | 'Medium' | 'High';
  oilType: string;
  isBlendWithGlide: boolean;
  points: readonly PtPoint[];
}

/**
 * Representative HVAC/R saturation P-T data (°F -> psig; negative values indicate in Hg vacuum).
 * Values are standard ASHRAE/NIST engineering reference points for exam & training drills.
 */
export const PT_REFRIGERANTS: Record<PtRefrigerantId, PtRefrigerantSpec> = {
  'R-410A': {
    id: 'R-410A',
    ashraeClass: 'A1',
    pressureClass104F: 'High',
    oilType: 'POE',
    isBlendWithGlide: false,
    points: [
      { tempF: 0, bubblePsig: 48.2, dewPsig: 48.0 },
      { tempF: 20, bubblePsig: 78.3, dewPsig: 78.0 },
      { tempF: 40, bubblePsig: 118.4, dewPsig: 118.0 },
      { tempF: 60, bubblePsig: 170.0, dewPsig: 169.5 },
      { tempF: 75, bubblePsig: 217.5, dewPsig: 217.0 },
      { tempF: 90, bubblePsig: 274.2, dewPsig: 273.6 },
      { tempF: 104, bubblePsig: 336.5, dewPsig: 335.8 },
      { tempF: 120, bubblePsig: 418.0, dewPsig: 417.2 },
    ],
  },
  'R-22': {
    id: 'R-22',
    ashraeClass: 'A1',
    pressureClass104F: 'High',
    oilType: 'Mineral / AB',
    isBlendWithGlide: false,
    points: [
      { tempF: 0, bubblePsig: 24.0, dewPsig: 24.0 },
      { tempF: 20, bubblePsig: 43.0, dewPsig: 43.0 },
      { tempF: 40, bubblePsig: 68.5, dewPsig: 68.5 },
      { tempF: 60, bubblePsig: 101.6, dewPsig: 101.6 },
      { tempF: 75, bubblePsig: 132.2, dewPsig: 132.2 },
      { tempF: 90, bubblePsig: 168.4, dewPsig: 168.4 },
      { tempF: 104, bubblePsig: 208.1, dewPsig: 208.1 },
      { tempF: 120, bubblePsig: 260.0, dewPsig: 260.0 },
    ],
  },
  'R-134a': {
    id: 'R-134a',
    ashraeClass: 'A1',
    pressureClass104F: 'Medium',
    oilType: 'POE / PAG',
    isBlendWithGlide: false,
    points: [
      { tempF: 0, bubblePsig: 6.5, dewPsig: 6.5 },
      { tempF: 20, bubblePsig: 18.4, dewPsig: 18.4 },
      { tempF: 40, bubblePsig: 35.0, dewPsig: 35.0 },
      { tempF: 60, bubblePsig: 57.4, dewPsig: 57.4 },
      { tempF: 75, bubblePsig: 78.7, dewPsig: 78.7 },
      { tempF: 90, bubblePsig: 104.3, dewPsig: 104.3 },
      { tempF: 104, bubblePsig: 132.8, dewPsig: 132.8 },
      { tempF: 120, bubblePsig: 171.2, dewPsig: 171.2 },
    ],
  },
  'R-407C': {
    id: 'R-407C',
    ashraeClass: 'A1',
    pressureClass104F: 'High',
    oilType: 'POE',
    isBlendWithGlide: true,
    points: [
      { tempF: 0, bubblePsig: 27.6, dewPsig: 18.5 },
      { tempF: 20, bubblePsig: 47.4, dewPsig: 34.4 },
      { tempF: 40, bubblePsig: 74.5, dewPsig: 56.9 },
      { tempF: 60, bubblePsig: 110.2, dewPsig: 87.3 },
      { tempF: 75, bubblePsig: 143.4, dewPsig: 116.4 },
      { tempF: 90, bubblePsig: 182.8, dewPsig: 151.6 },
      { tempF: 104, bubblePsig: 226.1, dewPsig: 190.8 },
      { tempF: 120, bubblePsig: 283.5, dewPsig: 243.4 },
    ],
  },
  'R-454B': {
    id: 'R-454B',
    ashraeClass: 'A2L',
    pressureClass104F: 'High',
    oilType: 'POE',
    isBlendWithGlide: true,
    points: [
      { tempF: 0, bubblePsig: 44.2, dewPsig: 41.8 },
      { tempF: 20, bubblePsig: 72.1, dewPsig: 68.7 },
      { tempF: 40, bubblePsig: 109.2, dewPsig: 104.8 },
      { tempF: 60, bubblePsig: 157.4, dewPsig: 151.8 },
      { tempF: 75, bubblePsig: 201.8, dewPsig: 195.2 },
      { tempF: 90, bubblePsig: 254.6, dewPsig: 247.0 },
      { tempF: 104, bubblePsig: 312.8, dewPsig: 304.1 },
      { tempF: 120, bubblePsig: 389.5, dewPsig: 379.8 },
    ],
  },
  'R-32': {
    id: 'R-32',
    ashraeClass: 'A2L',
    pressureClass104F: 'High',
    oilType: 'POE',
    isBlendWithGlide: false,
    points: [
      { tempF: 0, bubblePsig: 51.0, dewPsig: 51.0 },
      { tempF: 20, bubblePsig: 82.4, dewPsig: 82.4 },
      { tempF: 40, bubblePsig: 124.1, dewPsig: 124.1 },
      { tempF: 60, bubblePsig: 177.8, dewPsig: 177.8 },
      { tempF: 75, bubblePsig: 227.2, dewPsig: 227.2 },
      { tempF: 90, bubblePsig: 285.9, dewPsig: 285.9 },
      { tempF: 104, bubblePsig: 340.3, dewPsig: 340.3 },
      { tempF: 120, bubblePsig: 424.0, dewPsig: 424.0 },
    ],
  },
  'R-123': {
    id: 'R-123',
    ashraeClass: 'B1',
    pressureClass104F: 'Low',
    oilType: 'Mineral / AB',
    isBlendWithGlide: false,
    points: [
      { tempF: 20, bubblePsig: -25.1, dewPsig: -25.1 },
      { tempF: 40, bubblePsig: -21.9, dewPsig: -21.9 },
      { tempF: 60, bubblePsig: -16.8, dewPsig: -16.8 },
      { tempF: 75, bubblePsig: -11.4, dewPsig: -11.4 },
      { tempF: 90, bubblePsig: -4.2, dewPsig: -4.2 },
      { tempF: 104, bubblePsig: 7.4, dewPsig: 7.4 },
      { tempF: 120, bubblePsig: 16.5, dewPsig: 16.5 },
    ],
  },
  'R-290': {
    id: 'R-290',
    ashraeClass: 'A3',
    pressureClass104F: 'High',
    oilType: 'Mineral / POE',
    isBlendWithGlide: false,
    points: [
      { tempF: 0, bubblePsig: 23.8, dewPsig: 23.8 },
      { tempF: 20, bubblePsig: 40.9, dewPsig: 40.9 },
      { tempF: 40, bubblePsig: 63.7, dewPsig: 63.7 },
      { tempF: 60, bubblePsig: 93.1, dewPsig: 93.1 },
      { tempF: 75, bubblePsig: 120.2, dewPsig: 120.2 },
      { tempF: 90, bubblePsig: 152.1, dewPsig: 152.1 },
      { tempF: 104, bubblePsig: 186.6, dewPsig: 186.6 },
      { tempF: 120, bubblePsig: 232.1, dewPsig: 232.1 },
    ],
  },
};

export const PT_REFRIGERANT_LIST: readonly PtRefrigerantId[] = [
  'R-410A',
  'R-22',
  'R-134a',
  'R-407C',
  'R-454B',
  'R-32',
  'R-123',
  'R-290',
];

function interpolateLinear(
  x: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): number {
  if (x1 === x0) return y0;
  return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
}

export function lookupPressureAtTemp(
  refrigerantId: PtRefrigerantId,
  tempF: number,
): { bubblePsig: number; dewPsig: number } {
  const pts = PT_REFRIGERANTS[refrigerantId].points;
  if (tempF <= pts[0]!.tempF) {
    return { bubblePsig: pts[0]!.bubblePsig, dewPsig: pts[0]!.dewPsig };
  }
  const last = pts[pts.length - 1]!;
  if (tempF >= last.tempF) {
    return { bubblePsig: last.bubblePsig, dewPsig: last.dewPsig };
  }

  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (tempF >= a.tempF && tempF <= b.tempF) {
      return {
        bubblePsig: Number(
          interpolateLinear(tempF, a.tempF, a.bubblePsig, b.tempF, b.bubblePsig).toFixed(1),
        ),
        dewPsig: Number(
          interpolateLinear(tempF, a.tempF, a.dewPsig, b.tempF, b.dewPsig).toFixed(1),
        ),
      };
    }
  }
  return { bubblePsig: last.bubblePsig, dewPsig: last.dewPsig };
}

export function lookupTempAtPressure(
  refrigerantId: PtRefrigerantId,
  psig: number,
  pointType: 'bubble' | 'dew' = 'dew',
): number {
  const pts = PT_REFRIGERANTS[refrigerantId].points;
  const val = (p: PtPoint) => (pointType === 'bubble' ? p.bubblePsig : p.dewPsig);

  if (psig <= val(pts[0]!)) return pts[0]!.tempF;
  const last = pts[pts.length - 1]!;
  if (psig >= val(last)) return last.tempF;

  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const va = val(a);
    const vb = val(b);
    if (psig >= va && psig <= vb) {
      return Number(interpolateLinear(psig, va, a.tempF, vb, b.tempF).toFixed(1));
    }
  }
  return last.tempF;
}

export function checkNonCondensables(params: {
  refrigerantId: PtRefrigerantId;
  ambientTempF: number;
  measuredStaticPsig: number;
}): {
  expectedPsig: number;
  deltaPsig: number;
  likelyNonCondensables: boolean;
} {
  const { bubblePsig } = lookupPressureAtTemp(
    params.refrigerantId,
    params.ambientTempF,
  );
  const deltaPsig = Number((params.measuredStaticPsig - bubblePsig).toFixed(1));
  return {
    expectedPsig: bubblePsig,
    deltaPsig,
    likelyNonCondensables: deltaPsig >= 10,
  };
}

export interface PtChallenge {
  id: string;
  refrigerant: PtRefrigerantId;
  prompt: Record<Locale, string>;
  choices: Array<{
    id: string;
    label: Record<Locale, string>;
  }>;
  correctChoiceId: string;
  explanation: Record<Locale, string>;
}

export const PT_CHALLENGES: readonly PtChallenge[] = [
  {
    id: 'pt-01',
    refrigerant: 'R-410A',
    prompt: {
      en: 'An R-410A recovery cylinder sits in a 75°F shop and reads 255 psig. What does the P-T chart tell you?',
      es: 'Un cilindro de recuperación R-410A está en un taller a 75°F y marca 255 psig. ¿Qué indica la tabla P-T?',
    },
    choices: [
      { id: 'a', label: { en: 'Normal pure R-410A static pressure', es: 'Presión estática normal de R-410A puro' } },
      { id: 'b', label: { en: 'Non-condensables (air/nitrogen) are likely trapped inside', es: 'Es probable que haya no condensables (aire/nitrógeno) atrapados' } },
      { id: 'c', label: { en: 'The tank contains low-pressure R-123', es: 'El tanque contiene R-123 de baja presión' } },
    ],
    correctChoiceId: 'b',
    explanation: {
      en: 'At 75°F, pure R-410A saturates near 217.5 psig. A reading of 255 psig (+37.5 psig high) indicates trapped air or nitrogen.',
      es: 'A 75°F, el R-410A puro satura cerca de 217.5 psig. Una lectura de 255 psig (+37.5 psig alta) indica aire o nitrógeno atrapado.',
    },
  },
  {
    id: 'pt-02',
    refrigerant: 'R-407C',
    prompt: {
      en: 'When calculating evaporator superheat on an R-407C zeotropic blend, which saturation curve do you read?',
      es: 'Al calcular sobrecalentamiento del evaporador en una mezcla zeotrópica R-407C, ¿qué curva de saturación se lee?',
    },
    choices: [
      { id: 'a', label: { en: 'Dew point (vapor) pressure/temperature', es: 'Punto de rocío (dew point / vapor)' } },
      { id: 'b', label: { en: 'Bubble point (liquid) pressure/temperature', es: 'Punto de burbuja (bubble point / líquido)' } },
      { id: 'c', label: { en: 'Always 104°F regardless of suction pressure', es: 'Siempre 104°F sin importar la presión de succión' } },
    ],
    correctChoiceId: 'a',
    explanation: {
      en: 'Use Dew point for superheat (vapor leaving evaporator) and Bubble point for subcooling (liquid leaving condenser).',
      es: 'Use punto de rocío (Dew) para sobrecalentamiento y punto de burbuja (Bubble) para subenfriamiento.',
    },
  },
  {
    id: 'pt-03',
    refrigerant: 'R-123',
    prompt: {
      en: 'An idle R-123 chiller barrel is at 60°F. What is its standing pressure?',
      es: 'Un barril de chiller R-123 en reposo está a 60°F. ¿Cuál es su presión estática?',
    },
    choices: [
      { id: 'a', label: { en: 'Positive 57.4 psig', es: 'Positiva de 57.4 psig' } },
      { id: 'b', label: { en: 'In a vacuum (~16.8 in Hg vacuum)', es: 'En vacío (~16.8 in Hg de vacío)' } },
      { id: 'c', label: { en: 'Positive 170 psig', es: 'Positiva de 170 psig' } },
    ],
    correctChoiceId: 'b',
    explanation: {
      en: 'R-123 is a low-pressure refrigerant that remains in a vacuum below ~98°F, which is why air and moisture can leak inward.',
      es: 'El R-123 es de baja presión y permanece en vacío debajo de ~98°F, por lo que aire y humedad pueden infiltrarse.',
    },
  },
  {
    id: 'pt-04',
    refrigerant: 'R-454B',
    prompt: {
      en: 'How should R-454B (an A2L zeotropic blend with slight glide) be charged into a heat pump?',
      es: '¿Cómo debe cargarse R-454B (mezcla zeotrópica A2L con ligero glide) en una bomba de calor?',
    },
    choices: [
      { id: 'a', label: { en: 'As a liquid from the cylinder (throttled into suction if running)', es: 'Como líquido desde el cilindro (estrangulado en succión si opera)' } },
      { id: 'b', label: { en: 'Strictly as vapor from an upright tank to prevent fractionation', es: 'Estrictamente como vapor en posición vertical para evitar fraccionamiento' } },
      { id: 'c', label: { en: 'Mixed 50/50 with R-22', es: 'Mezclado 50/50 con R-22' } },
    ],
    correctChoiceId: 'a',
    explanation: {
      en: 'Blends with temperature glide (400-series) must be liquid-charged so the component ratios stay accurate.',
      es: 'Las mezclas con deslizamiento de temperatura (serie 400) deben cargarse en líquido para mantener la proporción exacta.',
    },
  },
  {
    id: 'pt-05',
    refrigerant: 'R-134a',
    prompt: {
      en: 'At 104°F, what is R-134a saturation pressure and its § 82.152 pressure class?',
      es: 'A 104°F, ¿cuál es la presión de saturación del R-134a y su clase en § 82.152?',
    },
    choices: [
      { id: 'a', label: { en: '~133 psig (~147 psia) — Medium-pressure', es: '~133 psig (~147 psia) — Presión media' } },
      { id: 'b', label: { en: '~336 psig — High-pressure', es: '~336 psig — Alta presión' } },
      { id: 'c', label: { en: '~7.4 psig — Low-pressure', es: '~7.4 psig — Baja presión' } },
    ],
    correctChoiceId: 'a',
    explanation: {
      en: 'Medium-pressure refrigerants fall between 45 and 170 psia at 104°F (~30 to 155 psig).',
      es: 'Los refrigerantes de presión media se ubican entre 45 y 170 psia a 104°F (~30 a 155 psig).',
    },
  },
];
