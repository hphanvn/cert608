import { OG_SIZE, renderCert608OgImage } from '@/lib/ogImageTemplate';

export const alt = 'Free EPA 608 Cheat Sheet (2027) — Table 1, Leak Rates & A2L';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function ReferenceOpenGraphImage() {
  return renderCert608OgImage({
    badge: '100% Free Reference · 40 CFR 82',
    title: 'HVAC 608 Cheat Sheet & Table 1 Evacuation Levels',
    subtitle:
      'Printable 2027 reference: 104°F pressure classes, Table 1 vacuum levels, 10%/20%/30% leak triggers & A2L cylinder rules.',
    stats: ['Table 1 Vacuum', '10% / 20% / 30% Leaks', 'A2L & Cylinders'],
    footerUrl: 'www.cert608.com/reference',
  });
}
