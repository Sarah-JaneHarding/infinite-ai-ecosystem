import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement, type ReactNode } from 'react';

import {
  ApprovalQueue,
  areSameQueueItems,
  reconcileQueueEntries,
  type ApprovalQueueEntry,
} from '../../src/components/approval/ApprovalQueue.js';
import type { PendingApproval } from '../../src/lib/approvals.js';

vi.mock('next/link', () => ({
  default: ({
    href,
    tabIndex,
    children,
  }: {
    href: string;
    tabIndex?: number;
    children: ReactNode;
  }) => createElement('a', { href, tabIndex }, children),
}));

const item = (n: number, over: Partial<PendingApproval> = {}): PendingApproval => ({
  id: `3a000000-0000-4000-8000-00000000000${n}`,
  runId: `7e1a0000-0000-4000-8000-00000000000${n}`,
  stepId: `gate-${n}`,
  requiredRole: 'hod',
  openedAt: `2026-10-0${n}T08:30:00.000Z`,
  ...over,
});

describe('ApprovalQueue rendering', () => {
  it('renders initial rows with entered transition state and collapsible cell wrappers', () => {
    const out = renderToStaticMarkup(
      createElement(ApprovalQueue, { items: [item(1), item(2)], role: 'hod' }),
    );
    expect(out).toContain('class="iai-approval-row');
    expect(out).toContain('data-transition-state="entered"');
    expect(out).toContain('class="iai-approval-cell"');
    expect(out).toContain('class="iai-approval-cell-inner"');
    expect(out).toContain('gate-1');
    expect(out).toContain('gate-2');
    expect(out).toContain('2026-10-01 08:30 UTC');
  });

  it('renders the empty status banner with its transition class when items is empty', () => {
    const out = renderToStaticMarkup(
      createElement(ApprovalQueue, { items: [], role: 'hod' }),
    );
    expect(out).toContain('iai-approval-empty');
    expect(out).toContain('Nothing is waiting for your decision.');
  });
});

describe('reconcileQueueEntries', () => {
  it('marks newly inserted items as entering while keeping existing items entered', () => {
    const prev: ApprovalQueueEntry[] = [{ item: item(1), state: 'entered' }];
    const next = reconcileQueueEntries(prev, [item(1), item(2)]);
    expect(next.map((e) => [e.item.stepId, e.state])).toEqual([
      ['gate-1', 'entered'],
      ['gate-2', 'entering'],
    ]);
  });

  it('keeps removed items at their slot in exiting state until transition completes', () => {
    const prev: ApprovalQueueEntry[] = [
      { item: item(1), state: 'entered' },
      { item: item(2), state: 'entered' },
      { item: item(3), state: 'entered' },
    ];
    const next = reconcileQueueEntries(prev, [item(1), item(3)]);
    expect(next.map((e) => [e.item.stepId, e.state])).toEqual([
      ['gate-1', 'entered'],
      ['gate-2', 'exiting'],
      ['gate-3', 'entered'],
    ]);
  });

  it('handles trailing removal and simultaneous additions cleanly', () => {
    const prev: ApprovalQueueEntry[] = [
      { item: item(1), state: 'entered' },
      { item: item(2), state: 'entered' },
    ];
    const next = reconcileQueueEntries(prev, [item(1), item(4)]);
    expect(next.map((e) => [e.item.stepId, e.state])).toEqual([
      ['gate-1', 'entered'],
      ['gate-2', 'exiting'],
      ['gate-4', 'entering'],
    ]);
  });

  it('restores an exiting item back to entered if it reappears before exit finishes', () => {
    const prev: ApprovalQueueEntry[] = [
      { item: item(1), state: 'entered' },
      { item: item(2), state: 'exiting' },
    ];
    const next = reconcileQueueEntries(prev, [item(1), item(2)]);
    expect(next.map((e) => [e.item.stepId, e.state])).toEqual([
      ['gate-1', 'entered'],
      ['gate-2', 'entered'],
    ]);
  });

  it('does not duplicate reordered items while still marking dropped items as exiting', () => {
    const prev: ApprovalQueueEntry[] = [
      { item: item(1), state: 'entered' },
      { item: item(2), state: 'entered' },
      { item: item(3), state: 'entered' },
    ];
    const next = reconcileQueueEntries(prev, [item(3), item(1)]);
    expect(next.map((e) => [e.item.stepId, e.state])).toEqual([
      ['gate-3', 'entered'],
      ['gate-1', 'entered'],
      ['gate-2', 'exiting'],
    ]);
  });
});

describe('areSameQueueItems', () => {
  it('detects equal vs changed item lists', () => {
    const a = [item(1), item(2)];
    expect(areSameQueueItems(a, [item(1), item(2)])).toBe(true);
    expect(areSameQueueItems(a, [item(1)])).toBe(false);
    expect(areSameQueueItems(a, [item(1), item(2, { stepId: 'updated' })])).toBe(false);
  });
});

describe('ApprovalQueue CSS transitions in globals.css', () => {
  it('compiles enter, exit, starting-style, and reduced-motion rules', async () => {
    const cssPath = fileURLToPath(
      new URL('../../src/app/globals.css', import.meta.url),
    );
    const css = readFileSync(cssPath, 'utf8');
    const out = (await postcss([tailwindcss()]).process(css, { from: cssPath })).css;

    expect(out).toContain('.iai-approval-row');
    expect(out).toContain('.iai-approval-cell');
    expect(out).toContain('grid-template-rows');
    expect(out).toContain('data-transition-state');
    expect(out).toContain('prefers-reduced-motion');
    expect(out).toContain('@starting-style');
  }, 60_000);
});
