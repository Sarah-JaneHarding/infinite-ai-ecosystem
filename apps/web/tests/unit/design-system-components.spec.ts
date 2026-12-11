import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import {
  Badge,
  Button,
  Card,
  InfinityMark,
  ModularCard,
  StatusPill,
} from '@infinite-ai/design-system';
import type { CardAccent } from '@infinite-ai/design-system';

const LEMNISCATE =
  'M16 8 C 5 8 5 24 16 24 C 27 24 37 8 48 8 C 59 8 59 24 48 24 C 37 24 27 8 16 8 Z';

const html = (el: Parameters<typeof renderToStaticMarkup>[0]): string =>
  renderToStaticMarkup(el);

describe('InfinityMark', () => {
  const markup = html(createElement(InfinityMark));

  it('is an image with an accessible name that includes "Infinite AI"', () => {
    expect(markup).toContain('role="img"');
    expect(markup).toMatch(/aria-label="[^"]*Infinite AI[^"]*"/);
  });

  it('draws the lemniscate in a 64 by 32 box as a single path', () => {
    expect(markup).toContain('viewBox="0 0 64 32"');
    expect(markup.match(/<path\b/g)).toHaveLength(1);
    expect(markup).toContain(`d="${LEMNISCATE}"`);
    expect(markup).not.toContain('<circle');
  });

  it('runs the gradient left to right, from the accent to the primary, by token', () => {
    expect(markup).toContain('x1="0%"');
    expect(markup).toContain('x2="100%"');
    const stops = [...markup.matchAll(/<stop\b[^>]*>/g)].map((m) => m[0]);
    expect(stops).toHaveLength(2);
    expect(stops[0]).toContain('offset="0%"');
    expect(stops[0]).toContain('var(--iai-accent)');
    expect(stops[1]).toContain('offset="100%"');
    expect(stops[1]).toContain('var(--iai-primary)');
  });

  it('strokes the path with its own gradient', () => {
    const id = /<linearGradient id="([^"]+)"/.exec(markup)?.[1] ?? '';
    expect(id).not.toBe('');
    expect(markup).toContain(`stroke="url(#${id})"`);
  });

  it('gives two marks on one page different gradient ids', () => {
    const two = html(
      createElement(
        'div',
        null,
        createElement(InfinityMark),
        createElement(InfinityMark),
      ),
    );
    const ids = [...two.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('keeps its public props: size, label, className', () => {
    const custom = html(
      createElement(InfinityMark, {
        size: 80,
        label: 'Infinite AI home',
        className: 'x',
      }),
    );
    expect(custom).toContain('width="80"');
    expect(custom).toContain('height="40"');
    expect(custom).toContain('aria-label="Infinite AI home"');
    expect(custom).toContain('class="x"');
  });
});

describe('Card and ModularCard', () => {
  const accents: readonly CardAccent[] = [
    'primary',
    'accent',
    'highlight',
    'success',
    'danger',
    'muted',
  ];
  const lineToken: Record<CardAccent, string> = {
    primary: '--iai-primary',
    accent: '--iai-accent',
    highlight: '--iai-highlight',
    success: '--iai-success',
    danger: '--iai-danger',
    muted: '--iai-text-subtle',
  };

  for (const accent of accents) {
    it(`renders the role name as text and puts ${lineToken[accent]} on the top line (${accent})`, () => {
      const markup = html(
        createElement(ModularCard, {
          accent,
          eyebrow: 'Head of Department',
          title: 'Pending review',
        }),
      );
      expect(markup).toContain('Head of Department');
      expect(markup).toContain('Pending review');
      expect(markup).toContain(`data-accent="${accent}"`);
      const line = /<div[^>]*data-accent="[^"]+"[^>]*>/.exec(markup)?.[0] ?? '';
      expect(line).toContain(`bg-[var(${lineToken[accent]})]`);
      expect(line).toContain('h-[3px]');
    });
  }

  it('defaults to the primary accent', () => {
    const markup = html(createElement(ModularCard, { title: 'T' }));
    expect(markup).toContain('data-accent="primary"');
  });

  it('has a neutral surface header, no gradient and no white text', () => {
    const markup = html(createElement(ModularCard, { title: 'T', eyebrow: 'E' }));
    expect(markup).toContain('bg-[var(--iai-surface)]');
    expect(markup).not.toContain('bg-gradient');
    expect(markup).not.toContain('text-white');
  });

  it('keeps the lift class, the emoji, status, duration and the call to action', () => {
    const markup = html(
      createElement(ModularCard, {
        title: 'T',
        emoji: 'X',
        status: 'Ready',
        duration: '5 min',
        cta: 'Go',
      }),
    );
    expect(markup).toContain('iai-card-lift');
    for (const text of ['Ready', '5 min', 'Go']) expect(markup).toContain(text);
    expect(markup).toContain('hover:text-[var(--iai-primary-text)]');
  });

  it('Card renders its children', () => {
    expect(html(createElement(Card, null, 'hello'))).toContain('hello');
  });
});

describe('Button', () => {
  const variants = ['primary', 'secondary', 'ghost', 'destructive'] as const;

  for (const variant of variants) {
    it(`${variant} renders its text, without text-white`, () => {
      const markup = html(createElement(Button, { variant, children: 'Save' }));
      expect(markup).toContain('Save');
      expect(markup).not.toContain('text-white');
    });
  }

  it('every filled variant pairs its fill with the text-on-fill token', () => {
    for (const [variant, fill] of [
      ['primary', '--iai-primary'],
      ['destructive', '--iai-danger'],
    ] as const) {
      const markup = html(createElement(Button, { variant, children: 'x' }));
      expect(markup).toContain(`bg-[var(${fill})]`);
      expect(markup).toContain('text-[var(--iai-primary-text)]');
    }
  });

  it('the primary hover fill also takes the text-on-fill token', () => {
    const markup = html(createElement(Button, { variant: 'primary', children: 'x' }));
    expect(markup).toContain('hover:bg-[var(--iai-primary-deep)]');
  });

  it('secondary draws its boundary with the input border token', () => {
    const markup = html(createElement(Button, { variant: 'secondary', children: 'x' }));
    expect(markup).toContain('border-[var(--iai-input-border)]');
  });
});

describe('Badge and StatusPill', () => {
  it('Badge renders its text for every variant', () => {
    for (const variant of ['default', 'success', 'warning', 'error', 'info'] as const) {
      expect(
        html(createElement(Badge, { variant, children: `badge ${variant}` })),
      ).toContain(`badge ${variant}`);
    }
  });

  it('StatusPill renders its label for every status', () => {
    const labels = {
      pending: 'Pending review',
      approved: 'Approved',
      rejected: 'Rejected',
      draft: 'Draft',
      live: 'Live',
    } as const;
    for (const [status, label] of Object.entries(labels)) {
      expect(
        html(
          createElement(StatusPill, {
            status: status as keyof typeof labels,
          }),
        ),
      ).toContain(label);
    }
  });
});
