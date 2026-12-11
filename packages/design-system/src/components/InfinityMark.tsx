import { useId } from 'react';

/**
 * The INFINITE-AI identity mark: the Lemniscate, one continuous cubic bezier path with no
 * start and no end (docs/BRAND_KIT.md, "Mark"). The stroke runs left to right from Neural
 * Violet (`--iai-accent`) to Plasma Cyan (`--iai-primary`); it is never reversed.
 *
 * Wordmark and clear-space rules belong to the page that places the mark, not to this
 * component. Accessible: role="img" + aria-label so screen readers announce the brand.
 */

export interface InfinityMarkProps {
  /** Rendered width in px; the height is half of it (the mark is 64 by 32). */
  readonly size?: number;
  readonly label?: string;
  readonly className?: string;
}

const LEMNISCATE =
  'M16 8 C 5 8 5 24 16 24 C 27 24 37 8 48 8 C 59 8 59 24 48 24 C 37 24 27 8 16 8 Z';

export function InfinityMark({
  size = 48,
  label = 'Infinite AI',
  className,
}: InfinityMarkProps) {
  // One gradient id per instance, so two marks on a page do not share (or break) a gradient.
  const id = `iai-mark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size / 2}
      viewBox="0 0 64 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--iai-accent)" />
          <stop offset="100%" stopColor="var(--iai-primary)" />
        </linearGradient>
      </defs>
      <path
        d={LEMNISCATE}
        stroke={`url(#${id})`}
        strokeWidth="3"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
