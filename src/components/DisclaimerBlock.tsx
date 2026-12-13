import { ExternalLink } from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  OFFICIAL_SOURCES,
} from '@/data/regulatoryConstants';

interface DisclaimerBlockProps {
  compact?: boolean;
  showLinks?: boolean;
  className?: string;
}

const KEY_LINKS = OFFICIAL_SOURCES.slice(0, 4);

export function DisclaimerBlock({
  compact = false,
  showLinks = true,
  className = '',
}: DisclaimerBlockProps) {
  return (
    <div
      className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] ${
        compact ? 'p-3.5 text-xs' : 'p-4 text-xs sm:text-sm'
      } text-[var(--ink-secondary)] ${className}`}
    >
      <p className="leading-relaxed text-[var(--ink-primary)] font-medium">
        {MANDATORY_DISCLAIMER}
      </p>
      {showLinks && (
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {KEY_LINKS.map((src) => (
            <li key={src.id}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-medium"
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
