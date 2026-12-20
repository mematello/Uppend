'use client';

import React, { useMemo } from 'react';
import { Panel } from './ui/Panel';
import { Chip } from './ui/Chip';
import {
  ARCHIVE_STATUSES,
  ArchiveInsightItem,
  MilestoneEntry,
  milestones,
  outcomesSplit,
  statusBreakdown,
} from '../lib/utils/archive-insights';
import { STATUS_CHIP, statusLabel } from '../lib/utils/status-chip';

export interface ArchiveSummaryProps {
  items: readonly ArchiveInsightItem[];
  activeStatus: string;
  onSelectStatus: (status: string) => void;
  onActivate?: () => void;
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatFullDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return null;
  return `${SHORT_MONTHS[monthIdx]} ${day}, ${year}`;
}

function getDateRangeFromApplied(items: readonly ArchiveInsightItem[]): {
  from: string;
  to: string;
} | null {
  let minDate: string | null = null;
  let maxDate: string | null = null;

  for (const item of items) {
    if (typeof item.date_applied !== 'string') continue;
    const trimmed = item.date_applied.trim();
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
    if (!match) continue;
    const iso = match[1];
    if (!formatFullDate(iso)) continue;
    if (minDate === null || iso < minDate) minDate = iso;
    if (maxDate === null || iso > maxDate) maxDate = iso;
  }

  if (!minDate || !maxDate) return null;
  const from = formatFullDate(minDate);
  const to = formatFullDate(maxDate);
  if (!from || !to) return null;
  return { from, to };
}

function MilestoneCompactRow({
  entry,
  statusKey,
}: {
  entry: MilestoneEntry;
  statusKey: 'interview' | 'screening';
}) {
  const formattedDate = formatFullDate(entry.dateApplied);
  const chipClass = STATUS_CHIP[statusKey] || 'chip-draft';

  return (
    <li className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-hairline last:border-b-0 min-w-0">
      <div className="min-w-0 break-words text-sm text-ink">
        <span className="font-medium">{entry.company || 'Unspecified'}</span>
        {' '}&mdash;{' '}
        <span className="text-muted-ink">{entry.role || 'Unspecified'}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {(formattedDate || entry.source) && (
          <span className="font-label text-xs text-muted-ink">
            {[formattedDate, entry.source].filter(Boolean).join(' \u00b7 ')}
          </span>
        )}
        <Chip className={chipClass}>{statusLabel(statusKey)}</Chip>
      </div>
    </li>
  );
}

export function ArchiveSummary({
  items,
  activeStatus,
  onSelectStatus,
  onActivate,
}: ArchiveSummaryProps) {
  const breakdown = useMemo(() => statusBreakdown(items), [items]);
  const outcomes = useMemo(() => outcomesSplit(items), [items]);
  const milestoneGroups = useMemo(() => milestones(items), [items]);
  const dateRange = useMemo(() => getDateRangeFromApplied(items), [items]);

  const repliedCount = outcomes.rejected + outcomes.movedForward;
  const offerCount = breakdown.counts.offer;
  const totalWord = breakdown.total === 1 ? 'application' : 'applications';
  const offerWord = offerCount === 1 ? 'offer' : 'offers';

  const dateClause = dateRange
    ? dateRange.from === dateRange.to
      ? ` on ${dateRange.from}`
      : ` between ${dateRange.from} and ${dateRange.to}`
    : '';

  const hasMilestones =
    milestoneGroups.offers.length > 0 ||
    milestoneGroups.interviews.length > 0 ||
    milestoneGroups.screenings.length > 0;

  const handleSelect = (status: string) => {
    onSelectStatus(status);
    onActivate?.();
  };

  return (
    <Panel className="p-5 mb-4 grid gap-5">
      <p className="font-display text-lg sm:text-xl text-ink leading-snug min-w-0 break-words">
        {breakdown.total} {totalWord}
        {dateClause}. {repliedCount} replied, {outcomes.movedForward} moved forward,{' '}
        {offerCount} {offerWord}.
      </p>

      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 min-w-0">
        <button
          type="button"
          aria-pressed={activeStatus === 'All'}
          onClick={() => handleSelect('All')}
          className={`min-h-[44px] px-2.5 py-2 rounded-ledger border border-hairline flex flex-col items-start justify-center gap-1 text-left transition-colors focus-ink ${
            activeStatus === 'All'
              ? 'bg-ink text-paper'
              : 'bg-card text-ink hover:bg-row-hover'
          }`}
        >
          <span className="font-display text-2xl leading-none tabular-nums">
            {breakdown.total}
          </span>
          <span className="font-label text-xs uppercase tracking-wider">Total</span>
        </button>

        {ARCHIVE_STATUSES.map((status) => {
          const count = breakdown.counts[status];
          if (count <= 0) return null;
          const isActive = activeStatus === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleSelect(status)}
              className={`min-h-[44px] px-2.5 py-2 rounded-ledger border border-hairline flex flex-col items-start justify-center gap-1 text-left transition-colors focus-ink ${
                isActive
                  ? 'bg-ink text-paper'
                  : 'bg-card text-ink hover:bg-row-hover'
              }`}
            >
              <span className="font-display text-2xl leading-none tabular-nums">
                {count}
              </span>
              <span className="font-label text-xs uppercase tracking-wider">
                {statusLabel(status)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-hairline pt-4 min-w-0">
        <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-2">
          Milestones
        </p>

        {!hasMilestones ? (
          <p className="text-sm text-muted-ink">
            No offers or interviews in this archive.
          </p>
        ) : (
          <div className="grid gap-3 min-w-0">
            {milestoneGroups.offers.length > 0 && (
              <ul className="grid gap-2 min-w-0">
                {milestoneGroups.offers.map((offer, idx) => {
                  const formattedDate = formatFullDate(offer.dateApplied);
                  const meta = [formattedDate, offer.source].filter(Boolean).join(' / ');
                  return (
                    <li
                      key={`offer-${offer.company}-${offer.role}-${idx}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-hairline last:border-b-0 min-w-0"
                    >
                      <div className="min-w-0 break-words">
                        <span className="font-display text-xl text-ink">
                          {offer.company || 'Unspecified'}
                        </span>
                        <span className="text-sm text-muted-ink">
                          {' '}&mdash; {offer.role || 'Unspecified'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {meta && (
                          <span className="font-label text-xs text-muted-ink">
                            {meta}
                          </span>
                        )}
                        <Chip className="chip-offer">Offer</Chip>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {(milestoneGroups.interviews.length > 0 ||
              milestoneGroups.screenings.length > 0) && (
              <ul className="min-w-0">
                {milestoneGroups.interviews.map((entry, idx) => (
                  <MilestoneCompactRow
                    key={`interview-${entry.company}-${entry.role}-${idx}`}
                    entry={entry}
                    statusKey="interview"
                  />
                ))}
                {milestoneGroups.screenings.map((entry, idx) => (
                  <MilestoneCompactRow
                    key={`screening-${entry.company}-${entry.role}-${idx}`}
                    entry={entry}
                    statusKey="screening"
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
