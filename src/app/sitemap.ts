import type { MetadataRoute } from 'next';
import { LAST_VERIFIED } from '@/data/regulatoryConstants';
import { SEO_GUIDES } from '@/data/seoGuides';
import { SITE_URL } from '@/lib/seo';

const CORE_ROUTES = [
  '/reference',
  '/schools',
  '/pricing',
  '/refer',
  '/study',
  '/drills',
  '/exam',
  '/sources',
  '/privacy',
  '/terms',
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const verifiedDate = new Date(`${LAST_VERIFIED}T00:00:00.000Z`);

  const bilingualAlternates = {
    languages: {
      'en-US': SITE_URL,
      'es-US': `${SITE_URL}/es`,
      'x-default': SITE_URL,
    },
  };

  return [
    {
      url: SITE_URL,
      lastModified: verifiedDate,
      changeFrequency: 'weekly',
      priority: 1.0,
      alternates: bilingualAlternates,
    },
    {
      url: `${SITE_URL}/es`,
      lastModified: verifiedDate,
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: bilingualAlternates,
    },
    {
      url: `${SITE_URL}/guides`,
      lastModified: verifiedDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...SEO_GUIDES.map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: verifiedDate,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    })),
    ...CORE_ROUTES.map((route) => ({
      url: `${SITE_URL}${route}`,
      lastModified: verifiedDate,
      changeFrequency:
        route === '/schools' || route === '/reference'
          ? ('weekly' as const)
          : ('monthly' as const),
      priority:
        route === '/reference' || route === '/schools' || route === '/pricing'
          ? 0.9
          : 0.7,
    })),
  ];
}
