import { describe, expect, it } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { SEO_GUIDES } from '@/data/seoGuides';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildPricingOffersJsonLd,
  buildWebAppJsonLd,
  extractAttributionRef,
  SITE_URL,
} from '@/lib/seo';

const BANNED_PUBLIC_TERMS = [
  'esco',
  'mainstream engineering',
  'skillcat',
  'rses',
  'official epa',
  'guaranteed pass',
] as const;

describe('SEO helpers & attribution', () => {
  it('extracts direct ref or normalized utm_source/utm_campaign', () => {
    expect(extractAttributionRef('?ref=cte_email')).toBe('cte_email');
    expect(extractAttributionRef('?ref=noe20&utm_source=tiktok')).toBe('noe20');
    expect(extractAttributionRef('?utm_source=google&utm_campaign=es-608')).toBe(
      'google_es-608',
    );
    expect(extractAttributionRef('?utm_source=reddit.com/r/HVAC')).toBe(
      'reddit_com_r_HVAC',
    );
    expect(extractAttributionRef('?utm_source=' + 'a'.repeat(60))).toHaveLength(
      40,
    );
    expect(extractAttributionRef('?foo=bar')).toBeNull();
    expect(extractAttributionRef('')).toBeNull();
  });

  it('populates default /opengraph-image unless hasColocatedOgImage is true', () => {
    const defaultMeta = buildPageMetadata({
      title: 'Pricing',
      description: 'Pricing description',
      path: '/pricing',
    });

    expect(defaultMeta.openGraph).toBeDefined();
    expect((defaultMeta.openGraph as { images?: unknown[] })?.images).toEqual([
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Pricing | Cert608',
      },
    ]);
    expect((defaultMeta.twitter as { images?: string[] })?.images).toEqual([
      '/opengraph-image',
    ]);

    const colocatedMeta = buildPageMetadata({
      title: 'Test Title',
      description: 'Test description',
      path: '/guides/test',
      alternatesLanguages: { 'en-US': '/guides/test', 'es-US': '/es' },
      hasColocatedOgImage: true,
    });

    expect(colocatedMeta.alternates?.canonical).toBe('/guides/test');
    expect(colocatedMeta.alternates?.languages).toEqual({
      'en-US': '/guides/test',
      'es-US': '/es',
    });
    expect(colocatedMeta.openGraph).toBeDefined();
    expect('images' in (colocatedMeta.openGraph ?? {})).toBe(false);
    expect(colocatedMeta.twitter).toBeDefined();
    expect('images' in (colocatedMeta.twitter ?? {})).toBe(false);
    expect(colocatedMeta.robots).toBeUndefined();

    const noIndexMeta = buildPageMetadata({
      title: 'Private',
      description: 'Private route',
      path: '/mistakes',
      noIndex: true,
      noFollow: true,
    });
    expect(noIndexMeta.robots).toEqual({ index: false, follow: false });
  });

  it('emits valid JSON-LD structures with exact pricing', () => {
    const webApp = buildWebAppJsonLd('en');
    expect(webApp['@context']).toBe('https://schema.org');
    expect(webApp['@type']).toBe('WebApplication');
    expect(Array.isArray(webApp.offers)).toBe(true);

    const pricing = buildPricingOffersJsonLd('/schools');
    expect(pricing['@context']).toBe('https://schema.org');
    expect((pricing.offers as { price: string }).price).toBe('199');

    const article = buildArticleJsonLd({
      title: 'Sample',
      description: 'Desc',
      path: '/guides/sample',
      citations: ['https://www.ecfr.gov/current/title-40'],
    });
    expect(article['@type']).toBe('TechArticle');

    const crumbs = buildBreadcrumbJsonLd([{ name: 'Home', path: '/' }]);
    expect(crumbs['@type']).toBe('BreadcrumbList');

    const faq = buildFaqJsonLd([{ question: 'Q?', answer: 'A.' }]);
    expect(faq['@type']).toBe('FAQPage');
  });
});

describe('SEO guides compliance & integrity', () => {
  it('has unique slugs, non-empty FAQs, valid .gov citations, and zero banned terms', () => {
    const slugs = new Set<string>();
    for (const guide of SEO_GUIDES) {
      expect(slugs.has(guide.slug)).toBe(false);
      slugs.add(guide.slug);

      expect(guide.faqs.length).toBeGreaterThanOrEqual(3);
      expect(guide.keyTakeaways.length).toBeGreaterThanOrEqual(3);
      expect(guide.citations.length).toBeGreaterThanOrEqual(2);

      for (const cit of guide.citations) {
        const parsed = new URL(cit.url);
        expect(parsed.protocol).toBe('https:');
        expect(['www.ecfr.gov', 'www.epa.gov']).toContain(parsed.host);
      }

      const fullText = JSON.stringify(guide).toLowerCase();
      for (const banned of BANNED_PUBLIC_TERMS) {
        expect(fullText.includes(banned)).toBe(false);
      }
    }
  });
});

describe('robots.txt and sitemap.xml', () => {
  it('includes all public routes and guides in sitemap and excludes private routes', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/es`);
    expect(urls).toContain(`${SITE_URL}/guides`);
    expect(urls).toContain(`${SITE_URL}/reference`);
    expect(urls).toContain(`${SITE_URL}/schools`);
    expect(urls).toContain(`${SITE_URL}/pricing`);

    for (const guide of SEO_GUIDES) {
      expect(urls).toContain(`${SITE_URL}/guides/${guide.slug}`);
    }

    expect(urls.some((u) => u.includes('/reports'))).toBe(false);
    expect(urls.some((u) => u.includes('/checkout'))).toBe(false);
    expect(urls.some((u) => u.includes('/api'))).toBe(false);
    expect(urls.some((u) => u.includes('/offline'))).toBe(false);
  });

  it('disallows private routes in robots.txt and points to sitemap', () => {
    const r = robots();
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rules?.disallow).toEqual([
      '/api/',
      '/checkout/',
      '/reports/',
      '/offline',
    ]);
  });
});
