'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly children: ReactNode;
}

const BASE =
  'inline-flex items-center justify-center font-medium rounded-[var(--iai-radius-md)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--iai-focus-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50';

// A fill always takes `--iai-primary-text` (white on the light fills, near-black on the bright
// dark ones; checked at 4.5:1 in both themes by test/theme-contrast.spec.ts). The destructive
// variant has no darker hover fill that is proven in both themes, so it lifts with a shadow.
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--iai-primary)] text-[var(--iai-primary-text)] hover:bg-[var(--iai-primary-deep)]',
  secondary:
    'border border-[var(--iai-input-border)] bg-[var(--iai-bg)] text-[var(--iai-text)] hover:bg-[var(--iai-surface)]',
  ghost: 'bg-transparent text-[var(--iai-text)] hover:bg-[var(--iai-surface)]',
  destructive:
    'bg-[var(--iai-danger)] text-[var(--iai-primary-text)] hover:shadow-[var(--iai-shadow-md)]',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
