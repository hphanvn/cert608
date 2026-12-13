import { OG_SIZE, renderCert608OgImage } from '@/lib/ogImageTemplate';

export const alt = 'Cert608: EPA 608 Exam Prep — 2027 A2L Practice Test & Cheat Sheet';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return renderCert608OgImage({
    badge: '2027 EPA 608 Ready · A2L / A3',
    title: 'Pass EPA Section 608 Without Outdated Study Guides',
    subtitle:
      'Free 20-question diagnostic with no signup, Table 1 Cheat Sheet, and 640 original EN & ES questions.',
    stats: ['640+ EN & ES Qs', 'Free 20-Q Quiz', 'One-Time From $12.99'],
  });
}
