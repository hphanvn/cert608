import { OG_SIZE, renderCert608OgImage } from '@/lib/ogImageTemplate';

export const alt = 'Cert608 en Español — Examen de Práctica EPA 608 2027 (A2L)';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function SpanishOpenGraphImage() {
  return renderCert608OgImage({
    badge: 'Actualizado 2027 · Español e Inglés',
    title: 'Examen de Práctica EPA 608 en Español (A2L / A3)',
    subtitle:
      'Quiz gratis de 20 preguntas sin cuenta, Tabla 1 de vacío, Audio Cram y 640 preguntas en español e inglés.',
    stats: ['640 Preguntas ES/EN', 'Quiz Gratis 20-Q', 'Sin Suscripciones'],
    footerUrl: 'www.cert608.com/es',
  });
}
