import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { AppProvider } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono-code',
  display: 'swap',
});

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '') ||
  'https://www.cert608.com';

const SITE_DESCRIPTION =
  'Independent, mobile-first U.S. EPA Section 608 certification study guide, mock exam simulator, and HVAC quick reference updated for 2026–2027 A2L rules (English & Español).';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: 'Cert608: EPA 608 Exam Prep',
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: './',
  },
  openGraph: {
    type: 'website',
    siteName: 'Cert608',
    title: 'Cert608: EPA 608 Exam Prep',
    description: SITE_DESCRIPTION,
    url: APP_URL,
    images: [
      {
        url: '/icons/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Cert608 EPA 608 Exam Prep',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Cert608: EPA 608 Exam Prep',
    description: SITE_DESCRIPTION,
    images: ['/icons/icon-512.png'],
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F6FA' },
    { media: '(prefers-color-scheme: dark)', color: '#181F2A' },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('cert608_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
        <Analytics />
      </body>
    </html>
  );
}
