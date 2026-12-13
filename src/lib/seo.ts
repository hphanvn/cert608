import type { Metadata } from 'next';
import {
  LAST_VERIFIED,
  PRICING_PLANS,
} from '@/data/regulatoryConstants';
import { sanitizeRefCode } from '@/lib/billing/checkoutParams';

export const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '') ||
  'https://www.cert608.com';

export const SITE_NAME = 'Cert608';
export const SITE_TITLE = 'Cert608: EPA 608 Exam Prep';
export const SITE_DESCRIPTION =
  'Independent, mobile-first U.S. EPA Section 608 certification study guide, mock exam simulator, and HVAC quick reference updated for 2026–2027 A2L rules (English & Español).';
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';

export function absoluteUrl(path: string): string {
  if (!path || path === '/') return SITE_URL;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export interface PageMetadataOptions {
  title?: string;
  absoluteTitle?: string;
  description: string;
  path: string;
  locale?: 'en_US' | 'es_US';
  keywords?: string[];
  alternatesLanguages?: Record<string, string>;
  ogType?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  hasColocatedOgImage?: boolean;
}

/**
 * Builds Next.js Metadata. Routes with a colocated opengraph-image.tsx pass
 * `hasColocatedOgImage: true` so Next.js wires the route's own image; all
 * other routes fall back to the root 1200x630 `/opengraph-image`.
 */
export function buildPageMetadata(options: PageMetadataOptions): Metadata {
  const {
    title,
    absoluteTitle,
    description,
    path,
    locale = 'en_US',
    keywords,
    alternatesLanguages,
    ogType = 'website',
    publishedTime,
    modifiedTime,
    noIndex = false,
    noFollow = false,
    hasColocatedOgImage = false,
  } = options;

  const resolvedTitle = absoluteTitle ?? (title ? `${title} | ${SITE_NAME}` : SITE_TITLE);
  const fallbackOgImages = hasColocatedOgImage
    ? undefined
    : [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: resolvedTitle,
        },
      ];

  const openGraph: Metadata['openGraph'] =
    ogType === 'article'
      ? {
          type: 'article',
          siteName: SITE_NAME,
          locale,
          url: absoluteUrl(path),
          title: resolvedTitle,
          description,
          ...(publishedTime ? { publishedTime } : {}),
          ...(modifiedTime ? { modifiedTime } : {}),
          ...(fallbackOgImages ? { images: fallbackOgImages } : {}),
        }
      : {
          type: 'website',
          siteName: SITE_NAME,
          locale,
          url: absoluteUrl(path),
          title: resolvedTitle,
          description,
          ...(fallbackOgImages ? { images: fallbackOgImages } : {}),
        };

  return {
    ...(absoluteTitle
      ? { title: { absolute: absoluteTitle } }
      : title
        ? { title }
        : {}),
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: path,
      ...(alternatesLanguages ? { languages: alternatesLanguages } : {}),
    },
    openGraph,
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description,
      ...(hasColocatedOgImage ? {} : { images: ['/opengraph-image'] }),
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: !noFollow,
          },
        }
      : {}),
  };
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl('/icons/icon-512.png'),
    email: SUPPORT_EMAIL,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: SUPPORT_EMAIL,
        availableLanguage: ['English', 'Spanish'],
      },
    ],
  };
}

export function buildWebSiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: ['en-US', 'es-US'],
  };
}

export function buildWebAppJsonLd(locale: 'en' | 'es' = 'en'): Record<string, unknown> {
  const isEs = locale === 'es';
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: isEs
      ? 'Cert608 en Español: Examen EPA 608'
      : SITE_TITLE,
    url: isEs ? absoluteUrl('/es') : SITE_URL,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (Web / PWA)',
    inLanguage: isEs ? 'es-US' : 'en-US',
    description: isEs
      ? 'Guía de estudio y simulador de examen EPA Sección 608 en español e inglés, actualizado a las reglas A2L/A3 2027.'
      : SITE_DESCRIPTION,
    offers: [
      {
        '@type': 'Offer',
        name: isEs ? 'Quiz Diagnóstico Gratis (20 Preguntas)' : 'Free 20-Q Diagnostic & Cheat Sheet',
        price: '0',
        priceCurrency: 'USD',
        url: absoluteUrl('/exam?mode=diagnostic'),
      },
      {
        '@type': 'Offer',
        name: PRICING_PLANS.cram14.name,
        price: '12.99',
        priceCurrency: 'USD',
        url: absoluteUrl('/pricing'),
      },
      {
        '@type': 'Offer',
        name: PRICING_PLANS.pass90.name,
        price: '24.99',
        priceCurrency: 'USD',
        url: absoluteUrl('/pricing'),
      },
      {
        '@type': 'Offer',
        name: PRICING_PLANS.team15.name,
        price: '199',
        priceCurrency: 'USD',
        url: absoluteUrl('/schools'),
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildFaqJsonLd(
  items: ReadonlyArray<{ question: string; answer: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildArticleJsonLd(params: {
  title: string;
  description: string;
  path: string;
  datePublished?: string;
  dateModified?: string;
  inLanguage?: 'en-US' | 'es-US';
  citations?: readonly string[];
}): Record<string, unknown> {
  const url = absoluteUrl(params.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: params.title,
    description: params.description,
    url,
    mainEntityOfPage: url,
    inLanguage: params.inLanguage ?? 'en-US',
    datePublished: params.datePublished ?? LAST_VERIFIED,
    dateModified: params.dateModified ?? LAST_VERIFIED,
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/icons/icon-512.png'),
      },
    },
    ...(params.citations && params.citations.length > 0
      ? { citation: [...params.citations] }
      : {}),
  };
}

export function buildPricingOffersJsonLd(
  path: '/pricing' | '/schools',
): Record<string, unknown> {
  if (path === '/schools') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: PRICING_PLANS.team15.name,
      description: PRICING_PLANS.team15.summary,
      url: absoluteUrl('/schools'),
      brand: {
        '@type': 'Brand',
        name: SITE_NAME,
      },
      offers: {
        '@type': 'Offer',
        name: PRICING_PLANS.team15.name,
        price: '199',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: absoluteUrl('/schools'),
      },
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_TITLE,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (Web / PWA)',
    url: absoluteUrl('/pricing'),
    offers: [
      {
        '@type': 'Offer',
        name: 'Free Diagnostic & Cheat Sheet',
        price: '0',
        priceCurrency: 'USD',
        url: absoluteUrl('/exam?mode=diagnostic'),
      },
      {
        '@type': 'Offer',
        name: PRICING_PLANS.cram14.name,
        price: '12.99',
        priceCurrency: 'USD',
        url: absoluteUrl('/pricing'),
      },
      {
        '@type': 'Offer',
        name: PRICING_PLANS.pass90.name,
        price: '24.99',
        priceCurrency: 'USD',
        url: absoluteUrl('/pricing'),
      },
      {
        '@type': 'Offer',
        name: PRICING_PLANS.team15.name,
        price: '199',
        priceCurrency: 'USD',
        url: absoluteUrl('/schools'),
      },
    ],
  };
}

/**
 * Extracts a cookieless referral attribution tag from `?ref=` or falls back
 * to `utm_source` + optional `utm_campaign`, sanitized to Stripe-safe ref rules.
 */
export function extractAttributionRef(search: string): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  const directRef = sanitizeRefCode(params.get('ref'));
  if (directRef) return directRef;

  const utmSource = params.get('utm_source')?.trim();
  if (!utmSource) return null;

  const utmCampaign = params.get('utm_campaign')?.trim();
  const rawCombined = utmCampaign ? `${utmSource}_${utmCampaign}` : utmSource;
  const normalized = rawCombined
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);

  return sanitizeRefCode(normalized) ?? null;
}
