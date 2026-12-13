import { OG_SIZE, renderCert608OgImage } from '@/lib/ogImageTemplate';
import { getSeoGuideBySlug, SEO_GUIDE_SLUGS } from '@/data/seoGuides';

export const alt = 'Cert608 EPA 608 Study Guide';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return SEO_GUIDE_SLUGS.map((slug) => ({ slug }));
}

export default async function GuideOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getSeoGuideBySlug(slug);

  return renderCert608OgImage({
    badge: guide?.ogBadge ?? '2027 EPA 608 Guide',
    title: guide?.metaTitle ?? 'EPA 608 Study Guide',
    subtitle:
      guide?.metaDescription ??
      'Verified 40 CFR Part 82 study guide and free sample practice questions.',
    stats: guide?.ogStats ?? ['40 CFR Part 82', 'Free Sample Quiz', 'EN & ES'],
    footerUrl: `www.cert608.com/guides/${slug}`,
  });
}
