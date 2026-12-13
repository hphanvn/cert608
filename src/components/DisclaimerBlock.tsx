import { ExternalLink } from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  MANDATORY_DISCLAIMER_ES,
  OFFICIAL_SOURCES,
} from '@/data/regulatoryConstants';

interface DisclaimerBlockProps {
  compact?: boolean;
  showLinks?: boolean;
  locale?: 'en' | 'es';
  className?: string;
}

const KEY_LINKS = OFFICIAL_SOURCES.slice(0, 4);

export function DisclaimerBlock({
  compact = false,
  showLinks = true,
  locale = 'en',
  className = '',
}: DisclaimerBlockProps) {
  const disclaimerText =
    locale === 'es' ? MANDATORY_DISCLAIMER_ES : MANDATORY_DISCLAIMER;

  return (
    <div
      className={`rounded-xl bg-[var(--surface-soft)] ${
        compact ? 'p-3.5 text-xs' : 'p-4 text-xs sm:text-sm'
      } text-[var(--ink-secondary)] ${className}`}
    >
      <p className="font-medium leading-relaxed text-[var(--ink-primary)]">
        {disclaimerText}
      </p>
      {showLinks && (
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {KEY_LINKS.map((src) => (
            <li key={src.id}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
              >
                <span>{src.citation}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
