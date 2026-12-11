import type { ReactNode } from 'react';

/**
 * The header's top-edge accent, a small token set (docs/BRAND_KIT.md). `muted` is the neutral
 * choice. Colour is never the only signal: the card's eyebrow and title are always text.
 */
export type CardAccent =
  'primary' | 'accent' | 'highlight' | 'success' | 'danger' | 'muted';

export interface ModularCardProps {
  readonly accent?: CardAccent;
  readonly eyebrow?: string;
  readonly title: string;
  readonly emoji?: string;
  readonly status?: string;
  readonly duration?: string;
  readonly cta?: string;
  readonly onCtaClick?: () => void;
  readonly children?: ReactNode;
  readonly className?: string;
}

// Full class names, so Tailwind finds them when it scans this package.
const ACCENT_LINE: Record<CardAccent, string> = {
  primary: 'bg-[var(--iai-primary)]',
  accent: 'bg-[var(--iai-accent)]',
  highlight: 'bg-[var(--iai-highlight)]',
  success: 'bg-[var(--iai-success)]',
  danger: 'bg-[var(--iai-danger)]',
  muted: 'bg-[var(--iai-text-subtle)]',
};

export function ModularCard({
  accent = 'primary',
  eyebrow,
  title,
  emoji,
  status,
  duration,
  cta,
  onCtaClick,
  children,
  className = '',
}: ModularCardProps) {
  return (
    <article
      className={`iai-card-lift rounded-[var(--iai-radius-xl)] overflow-hidden bg-[var(--iai-bg)] border border-[var(--iai-border)] shadow-[var(--iai-shadow-md)] ${className}`}
    >
      {/* Neutral surface header with a 3 px accent line on its top edge */}
      <div
        aria-hidden
        data-accent={accent}
        className={`h-[3px] ${ACCENT_LINE[accent]}`}
      />
      <div className="bg-[var(--iai-surface)] p-[var(--iai-space-9)] text-[var(--iai-text)]">
        {eyebrow && (
          <p
            className="uppercase tracking-widest text-xs text-[var(--iai-text-muted)] mb-1"
            style={{ fontFamily: 'var(--iai-font-mono)' }}
          >
            {eyebrow}
          </p>
        )}
        <div className="flex items-start gap-3">
          {emoji && (
            <span className="text-3xl leading-none" role="img" aria-hidden>
              {emoji}
            </span>
          )}
          <h2
            className="text-xl font-bold leading-tight"
            style={{ fontFamily: 'var(--iai-font-display)' }}
          >
            {title}
          </h2>
        </div>
      </div>

      {/* Body */}
      <div className="p-[var(--iai-space-9)]">
        {(status ?? duration) && (
          <div className="flex items-center justify-between mb-[var(--iai-space-8)]">
            {status && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--iai-surface)] text-[var(--iai-text-subtle)] border border-[var(--iai-border)]">
                {status}
              </span>
            )}
            {duration && (
              <span
                className="text-xs text-[var(--iai-text-subtle)]"
                style={{ fontFamily: 'var(--iai-font-mono)' }}
              >
                {duration}
              </span>
            )}
          </div>
        )}
        {children}
        {cta && (
          <button
            onClick={onCtaClick}
            className="mt-[var(--iai-space-8)] w-full py-2.5 rounded-[var(--iai-radius-md)] text-sm font-medium text-[var(--iai-primary)] border border-[var(--iai-primary)] hover:bg-[var(--iai-primary)] hover:text-[var(--iai-primary-text)] transition-colors"
          >
            {cta}
          </button>
        )}
      </div>
    </article>
  );
}

export interface CardProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-[var(--iai-radius-xl)] bg-[var(--iai-bg)] border border-[var(--iai-border)] shadow-[var(--iai-shadow-sm)] p-[var(--iai-space-9)] ${className}`}
    >
      {children}
    </div>
  );
}
