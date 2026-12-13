import { ImageResponse } from 'next/og';

export const OG_SIZE = {
  width: 1200,
  height: 630,
} as const;

export interface OgImageOptions {
  badge: string;
  title: string;
  subtitle: string;
  stats: readonly [string, string, string];
  footerUrl?: string;
}

export function renderCert608OgImage({
  badge,
  title,
  subtitle,
  stats,
  footerUrl = 'www.cert608.com',
}: OgImageOptions): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '54px 64px',
          background: 'linear-gradient(135deg, #101722 0%, #1A2639 60%, #1D3557 100%)',
          color: '#F8FAFC',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                backgroundColor: '#3B82F6',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: 800,
              }}
            >
              608
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              Cert608
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(59, 130, 246, 0.2)',
              border: '1px solid rgba(96, 165, 250, 0.45)',
              color: '#93C5FD',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            {badge}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            maxWidth: '1040px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '52px',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '25px',
              lineHeight: 1.4,
              color: '#CBD5E1',
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 163, 184, 0.25)',
            paddingTop: '24px',
          }}
        >
          <div style={{ display: 'flex', gap: '14px' }}>
            {stats.map((stat) => (
              <div
                key={stat}
                style={{
                  display: 'flex',
                  padding: '10px 16px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#E2E8F0',
                }}
              >
                {stat}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: '20px',
              fontWeight: 700,
              color: '#93C5FD',
            }}
          >
            {footerUrl}
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
