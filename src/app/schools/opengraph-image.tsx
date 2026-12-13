import { OG_SIZE, renderCert608OgImage } from '@/lib/ogImageTemplate';

export const alt = 'Cert608 for Trade Schools, Apartment Teams & Supply Houses';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function SchoolsOpenGraphImage() {
  return renderCert608OgImage({
    badge: 'Schools & Shops · 15 Seats / $199',
    title: 'Get Every Tech & Student Ready Before Exam Day',
    subtitle:
      'Equip 15 technicians or students for 1 full year ($13.26/tech). Live Readiness Roster, EN/ES toggle & verifiable Score Sheets.',
    stats: ['15 Seats · $199/yr', 'Readiness Roster', 'EN ↔ ES + Audio'],
    footerUrl: 'www.cert608.com/schools',
  });
}
