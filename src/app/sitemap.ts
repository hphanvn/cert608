import type { MetadataRoute } from 'next';

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '') ||
  'https://www.cert608.com';

const ROUTES = [
  '/',
  '/schools',
  '/es',
  '/pricing',
  '/reference',
  '/study',
  '/drills',
  '/exam',
  '/sources',
  '/privacy',
  '/terms',
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map((route) => ({
    url: `${APP_URL}${route}`,
    lastModified,
    changeFrequency: route === '/' || route === '/schools' || route === '/es' ? 'weekly' : 'monthly',
    priority: route === '/' ? 1.0 : route === '/schools' || route === '/es' || route === '/pricing' ? 0.9 : 0.7,
  }));
}
