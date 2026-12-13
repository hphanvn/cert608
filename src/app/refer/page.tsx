import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { ReferWorkspaceClient } from '@/components/ReferWorkspaceClient';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Refer Classmates & Earn $5 Cashback | Instructor & Creator Partners',
  description:
    'Give classmates $5 off the Cert608 90-Day EPA 608 Exam Pass and get $5 automatically refunded to your card per friend. Includes custom promo codes and tracked links for HVAC instructors and creators.',
  path: '/refer',
  keywords: [
    'EPA 608 study guide referral',
    'Cert608 discount code',
    'HVAC instructor EPA 608 partner',
  ],
});

export default function ReferPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Refer & Earn', path: '/refer' },
        ])}
      />
      <ReferWorkspaceClient />
    </>
  );
}
