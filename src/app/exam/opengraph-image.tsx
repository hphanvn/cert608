import { OG_SIZE, renderCert608OgImage } from '@/lib/ogImageTemplate';

export const alt = 'Free EPA 608 Mock Exam & 20-Question Diagnostic | Cert608';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function ExamOpenGraphImage() {
  return renderCert608OgImage({
    badge: 'Free 20-Q Diagnostic · No Signup',
    title: 'Test Your 2027 EPA 608 Readiness in 5 Minutes',
    subtitle:
      '5 questions from each section (Core, Type I, II & III) with 70% pass grading and instant eCFR explanations.',
    stats: ['20-Q Free Quiz', '100-Q Universal Mock', 'EN ↔ ES Bilingual'],
    footerUrl: 'www.cert608.com/exam',
  });
}
