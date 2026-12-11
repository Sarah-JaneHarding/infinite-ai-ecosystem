'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type TransitionEvent } from 'react';
import { approvalHref, formatOpened, type PendingApproval } from '@/lib/approvals';

interface Props {
  readonly items: readonly PendingApproval[];
  readonly role: string;
}

export type ApprovalTransitionState = 'entering' | 'entered' | 'exiting';

export interface ApprovalQueueEntry {
  readonly item: PendingApproval;
  readonly state: ApprovalTransitionState;
}

/** Fallback cleanup delay slightly longer than `--iai-duration-slow` (250ms). */
export const APPROVAL_EXIT_TRANSITION_MS = 280;

const TH =
  'text-left text-xs font-semibold uppercase tracking-wide px-3 py-2.5 border-b border-[var(--iai-border)] whitespace-nowrap';

export function areSameQueueItems(
  prev: readonly PendingApproval[],
  next: readonly PendingApproval[],
): boolean {
  if (prev === next) return true;
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i += 1) {
    const a = prev[i];
    const b = next[i];
    if (
      a === undefined ||
      b === undefined ||
      a.id !== b.id ||
      a.runId !== b.runId ||
      a.stepId !== b.stepId ||
      a.openedAt !== b.openedAt
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Reconciles rendered queue entries against the latest `items` prop:
 * - Newly added items enter in `'entering'` state so CSS transitions animate them in.
 * - Removed items stay in `'exiting'` state at their slot until their CSS transition finishes.
 * - Items that reappear while still exiting reverse cleanly back to `'entered'`.
 */
export function reconcileQueueEntries(
  prev: readonly ApprovalQueueEntry[],
  nextItems: readonly PendingApproval[],
): ApprovalQueueEntry[] {
  const nextById = new Map(nextItems.map((item) => [item.id, item]));
  const prevById = new Map(prev.map((entry) => [entry.item.id, entry]));

  const merged: ApprovalQueueEntry[] = [];
  let prevIndex = 0;

  for (const nextItem of nextItems) {
    while (prevIndex < prev.length) {
      const candidate = prev[prevIndex];
      if (candidate === undefined || nextById.has(candidate.item.id)) {
        break;
      }
      merged.push({ item: candidate.item, state: 'exiting' });
      prevIndex += 1;
    }

    if (prev[prevIndex]?.item.id === nextItem.id) {
      prevIndex += 1;
    }

    const existing = prevById.get(nextItem.id);
    if (existing === undefined) {
      merged.push({ item: nextItem, state: 'entering' });
    } else if (existing.state === 'exiting') {
      merged.push({ item: nextItem, state: 'entered' });
    } else {
      merged.push({ item: nextItem, state: existing.state });
    }
  }

  while (prevIndex < prev.length) {
    const candidate = prev[prevIndex];
    if (candidate !== undefined && !nextById.has(candidate.item.id)) {
      merged.push({ item: candidate.item, state: 'exiting' });
    }
    prevIndex += 1;
  }

  return merged;
}

export function ApprovalQueue({ items, role }: Props) {
  const [entries, setEntries] = useState<readonly ApprovalQueueEntry[]>(() =>
    items.map((item) => ({ item, state: 'entered' })),
  );
  const prevItemsRef = useRef<readonly PendingApproval[]>(items);
  const exitTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (areSameQueueItems(prevItemsRef.current, items)) return;
    prevItemsRef.current = items;
    setEntries((prev) => reconcileQueueEntries(prev, items));
  }, [items]);

  // Commit `'entering'` styles first, then advance to `'entered'` to trigger CSS transitions.
  useEffect(() => {
    if (!entries.some((entry) => entry.state === 'entering')) return;
    let frame1 = 0;
    let frame2 = 0;
    frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        setEntries((prev) =>
          prev.map((entry) =>
            entry.state === 'entering' ? { ...entry, state: 'entered' } : entry,
          ),
        );
      });
    });
    return () => {
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
    };
  }, [entries]);

  // Clean up exiting rows once their CSS transition completes (with a reduced-motion-aware fallback).
  useEffect(() => {
    const timers = exitTimersRef.current;
    const exitingIds = new Set(
      entries.filter((entry) => entry.state === 'exiting').map((entry) => entry.item.id),
    );

    for (const [id, timer] of timers) {
      if (!exitingIds.has(id)) {
        window.clearTimeout(timer);
        timers.delete(id);
      }
    }

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reducedMotion ? 0 : APPROVAL_EXIT_TRANSITION_MS;

    for (const id of exitingIds) {
      if (!timers.has(id)) {
        const timer = window.setTimeout(() => {
          timers.delete(id);
          setEntries((prev) =>
            prev.filter((entry) => !(entry.item.id === id && entry.state === 'exiting')),
          );
        }, delay);
        timers.set(id, timer);
      }
    }
  }, [entries]);

  useEffect(() => {
    const timers = exitTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  function handleRowTransitionEnd(
    id: string,
    event: TransitionEvent<HTMLTableRowElement>,
  ) {
    if (event.target !== event.currentTarget || event.propertyName !== 'opacity') {
      return;
    }
    setEntries((prev) =>
      prev.filter((entry) => !(entry.item.id === id && entry.state === 'exiting')),
    );
  }

  return (
    <section aria-labelledby="approvals-heading">
      <h1
        id="approvals-heading"
        className="text-2xl font-bold text-[var(--iai-text)] mb-1"
        style={{ fontFamily: 'var(--iai-font-title)' }}
      >
        Approvals
      </h1>
      <p className="text-sm text-[var(--iai-text-subtle)] mb-6">
        Work waiting for a decision from your role ({role}). Nothing here is applied until
        a person decides it.
      </p>

      {entries.length === 0 ? (
        <p
          role="status"
          className="iai-approval-empty rounded-lg border border-[var(--iai-border)] px-4 py-10 text-center text-sm text-[var(--iai-text-subtle)]"
        >
          Nothing is waiting for your decision.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--iai-border)]">
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Pending approvals</caption>
            <thead>
              <tr className="bg-[var(--iai-surface-raised)] text-[var(--iai-text-subtle)]">
                <th scope="col" className={TH}>
                  Step
                </th>
                <th scope="col" className={TH}>
                  Opened
                </th>
                <th scope="col" className={TH}>
                  Task
                </th>
                <th scope="col" className={TH}>
                  <span className="sr-only">Review</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map(({ item, state }) => {
                const isExiting = state === 'exiting';
                return (
                  <tr
                    key={item.id}
                    data-transition-state={state}
                    aria-hidden={isExiting || undefined}
                    onTransitionEnd={(e) => handleRowTransitionEnd(item.id, e)}
                    className="iai-approval-row hover:bg-[var(--iai-bg-subtle)]"
                  >
                    <td className="px-3 font-medium text-[var(--iai-text)]">
                      <div className="iai-approval-cell">
                        <div className="iai-approval-cell-inner">{item.stepId}</div>
                      </div>
                    </td>
                    <td className="px-3 text-[var(--iai-text-subtle)] whitespace-nowrap">
                      <div className="iai-approval-cell">
                        <div className="iai-approval-cell-inner">
                          {formatOpened(item.openedAt)}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 font-mono text-xs text-[var(--iai-text-subtle)]">
                      <div className="iai-approval-cell">
                        <div className="iai-approval-cell-inner">
                          {item.id.slice(0, 8)}
                        </div>
                      </div>
                    </td>
                    <td className="px-3">
                      <div className="iai-approval-cell">
                        <div className="iai-approval-cell-inner">
                          <Link
                            href={approvalHref(item)}
                            tabIndex={isExiting ? -1 : undefined}
                            className="text-[var(--iai-primary)] hover:underline"
                          >
                            Review
                          </Link>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

