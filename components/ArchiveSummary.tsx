'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Panel } from './ui/Panel';
import {
  ARCHIVE_STATUSES,
  ArchiveInsightItem,
  averageFitSummary,
  coverLetterSplit,
  monthlyActivity,
  offers,
  sourceBreakdown,
  statusBreakdown,
  topRejectionReasons,
  topTechStack,
} from '../lib/utils/archive-insights';
import { statusLabel } from '../lib/utils/status-chip';

export interface ArchiveSummaryProps {
  items: readonly ArchiveInsightItem[];
  activeStatus: string;
  onSelectStatus: (status: string) => void;
}

export function ArchiveSummary({
  items,
  activeStatus,
  onSelectStatus,
}: ArchiveSummaryProps) {
  const [showInsights, setShowInsights] = useState(false);

  const breakdown = useMemo(() => statusBreakdown(items), [items]);
  const offerList = useMemo(() => offers(items), [items]);
  const sources = useMemo(() => sourceBreakdown(items), [items]);
  const activity = useMemo(() => monthlyActivity(items), [items]);
  const fitSummary = useMemo(() => averageFitSummary(items), [items]);
  const techStack = useMemo(() => topTechStack(items, 10), [items]);
  const rejections = useMemo(() => topRejectionReasons(items, 5), [items]);
  const coverLetters = useMemo(() => coverLetterSplit(items), [items]);

  const maxMonthCount = useMemo(
    () => activity.months.reduce((max, row) => (row.count > max ? row.count : max), 0),
    [activity.months]
  );

  const hasInsights =
    breakdown.submittedCount > 0 ||
    sources.length > 0 ||
    activity.months.length > 0 ||
    fitSummary.role !== null ||
    fitSummary.culture !== null ||
    techStack.length > 0 ||
    rejections.length > 0 ||
    coverLetters.sent.total > 0 ||
    coverLetters.notSent.total > 0;

  return (
    <Panel className="p-5 mb-4 grid gap-5">
      <div className="flex flex-wrap gap-2 min-w-0">
        <button
          type="button"
          aria-pressed={activeStatus === 'All'}
          onClick={() => onSelectStatus('All')}
          className={`min-h-[44px] px-3 rounded-ledger font-label text-xs uppercase tracking-wider transition-colors whitespace-nowrap ${
            activeStatus === 'All' ? 'btn-primary' : 'btn-secondary'
          }`}
        >
          Total ({breakdown.total})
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
              onClick={() => onSelectStatus(status)}
              className={`min-h-[44px] px-3 rounded-ledger font-label text-xs uppercase tracking-wider transition-colors whitespace-nowrap ${
                isActive ? 'btn-primary' : 'btn-secondary'
              }`}
            >
              {statusLabel(status)} ({count})
            </button>
          );
        })}
      </div>

      <div className="border-t border-hairline pt-4 min-w-0">
        <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-2">
          Offers
        </p>
        {offerList.length === 0 ? (
          <p className="text-sm text-muted-ink">No offers in this archive.</p>
        ) : (
          <ul className="grid gap-1.5 text-sm text-ink min-w-0">
            {offerList.map((offer, idx) => (
              <li
                key={`${offer.company}-${offer.role}-${idx}`}
                className="min-w-0 break-words"
              >
                {offer.company || 'Unspecified'} &mdash; {offer.role || 'Unspecified'}
              </li>
            ))}
          </ul>
        )}
      </div>

      {hasInsights && (
        <div className="border-t border-hairline pt-4 min-w-0">
          <button
            type="button"
            aria-expanded={showInsights}
            onClick={() => setShowInsights((prev) => !prev)}
            className="btn-secondary min-h-[44px] px-4 rounded-ledger text-sm font-medium inline-flex items-center gap-2"
          >
            <span>{showInsights ? 'Hide insights' : 'Show insights'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showInsights ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showInsights && (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5 min-w-0">
              {breakdown.submittedCount > 0 && breakdown.responseRate !== null && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink">
                    Response rate
                  </p>
                  <p className="font-display text-2xl text-ink mt-1 tabular-nums">
                    {Math.round(breakdown.responseRate * 100)}%
                  </p>
                  <p className="font-label text-xs text-muted-ink mt-1">
                    {breakdown.respondedCount} of {breakdown.submittedCount} submitted
                  </p>
                  <p className="text-xs text-muted-ink mt-2 break-words">
                    Based on each application&apos;s current status; earlier stages are not recorded.
                  </p>
                </div>
              )}

              {(fitSummary.role !== null || fitSummary.culture !== null) && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink">
                    Average fit
                  </p>
                  <dl className="grid grid-cols-2 gap-4 mt-2">
                    <div className="min-w-0">
                      <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                        Role fit
                      </dt>
                      <dd className="font-display text-2xl text-ink mt-0.5 tabular-nums">
                        {fitSummary.role !== null ? fitSummary.role.toFixed(1) : 'n/a'}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                        Culture fit
                      </dt>
                      <dd className="font-display text-2xl text-ink mt-0.5 tabular-nums">
                        {fitSummary.culture !== null ? fitSummary.culture.toFixed(1) : 'n/a'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {sources.length > 0 && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
                    Sources
                  </p>
                  <ul className="grid gap-3 min-w-0">
                    {sources.map((row) => {
                      const pct = Math.max(0, Math.min(100, row.percent));
                      return (
                        <li key={row.label} className="grid gap-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 text-sm min-w-0">
                            <span className="text-ink font-medium min-w-0 break-words">
                              {row.label}
                            </span>
                            <span className="font-label text-xs text-muted-ink shrink-0 tabular-nums">
                              {row.count} ({Math.round(row.percent)}%)
                            </span>
                          </div>
                          <div className="bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger h-2 overflow-hidden">
                            <div
                              className="bg-ink h-2 rounded-ledger"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="font-label text-xs text-muted-ink">
                            {row.responded} replies, {row.offers} offers
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {activity.months.length > 0 && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-1">
                    Monthly activity
                  </p>
                  <p className="font-label text-xs text-muted-ink mb-3 break-words">
                    {activity.averagePerWeek.toFixed(1)} / week
                    {activity.dateRange
                      ? ` (${activity.dateRange.from} to ${activity.dateRange.to})`
                      : ''}
                  </p>
                  <ul className="grid gap-2.5 min-w-0">
                    {activity.months.map((row) => {
                      const pct =
                        maxMonthCount > 0 ? (row.count / maxMonthCount) * 100 : 0;
                      return (
                        <li key={row.month} className="grid gap-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 text-sm min-w-0">
                            <span className="font-label text-xs text-ink">
                              {row.month}
                            </span>
                            <span className="font-label text-xs text-muted-ink tabular-nums">
                              {row.count}
                            </span>
                          </div>
                          <div className="bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger h-2 overflow-hidden">
                            <div
                              className="bg-ink h-2 rounded-ledger"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {techStack.length > 0 && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
                    Top tech stack
                  </p>
                  <ul className="grid gap-1.5 text-sm min-w-0">
                    {techStack.map((row) => (
                      <li
                        key={row.label}
                        className="flex items-baseline justify-between gap-2 min-w-0"
                      >
                        <span className="text-ink min-w-0 break-words">{row.label}</span>
                        <span className="font-label text-xs text-muted-ink shrink-0 tabular-nums">
                          {row.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {rejections.length > 0 && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
                    Common rejection reasons
                  </p>
                  <ul className="grid gap-1.5 text-sm min-w-0">
                    {rejections.map((row) => (
                      <li
                        key={row.label}
                        className="flex items-baseline justify-between gap-2 min-w-0"
                      >
                        <span className="text-ink min-w-0 break-words">{row.label}</span>
                        <span className="font-label text-xs text-muted-ink shrink-0 tabular-nums">
                          {row.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(coverLetters.sent.total > 0 || coverLetters.notSent.total > 0) && (
                <div className="border border-hairline rounded-ledger p-4 min-w-0">
                  <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
                    Cover letter
                  </p>
                  <dl className="grid grid-cols-2 gap-4 text-sm min-w-0">
                    <div className="min-w-0">
                      <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                        Sent
                      </dt>
                      <dd className="text-ink mt-1 tabular-nums">
                        {coverLetters.sent.total} ({coverLetters.sent.responded} replies)
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                        Not sent
                      </dt>
                      <dd className="text-ink mt-1 tabular-nums">
                        {coverLetters.notSent.total} ({coverLetters.notSent.responded} replies)
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
