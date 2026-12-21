'use client';

import React, { useMemo } from 'react';
import { Panel } from './ui/Panel';
import {
  ArchiveInsightItem,
  averageFitSummary,
  coverLetterSplit,
  monthlySeries,
  outcomesSplit,
  sourceBreakdown,
  topTechStack,
} from '../lib/utils/archive-insights';

export interface ArchiveInsightsProps {
  items: readonly ArchiveInsightItem[];
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatMonthYear(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const idx = Number(match[2]) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${SHORT_MONTHS[idx]} ${match[1]}`;
}

export function ArchiveInsights({ items }: ArchiveInsightsProps) {
  const outcomes = useMemo(() => outcomesSplit(items), [items]);
  const sources = useMemo(() => sourceBreakdown(items), [items]);
  const series = useMemo(() => monthlySeries(items), [items]);
  const techStack = useMemo(() => topTechStack(items, 8), [items]);
  const fitSummary = useMemo(() => averageFitSummary(items), [items]);
  const coverLetters = useMemo(() => coverLetterSplit(items), [items]);

  const hasOutcomes = outcomes.submitted > 0;
  const hasSources = sources.length > 0;
  const hasActivity = series.months.length > 0;
  const hasTech = techStack.length > 0;
  const hasDetails =
    fitSummary.role !== null ||
    fitSummary.culture !== null ||
    coverLetters.sent.total > 0 ||
    coverLetters.notSent.total > 0;

  if (!hasOutcomes && !hasSources && !hasActivity && !hasTech && !hasDetails) {
    return (
      <Panel className="p-5 mb-8">
        <p className="text-sm text-muted-ink">Not enough data for insights.</p>
      </Panel>
    );
  }

  const replies = outcomes.rejected + outcomes.movedForward;
  const rejectionOfRepliesPct =
    replies > 0 ? Math.round((outcomes.rejected / replies) * 100) : 0;

  const noReplyPct =
    outcomes.submitted > 0 ? (outcomes.noReply / outcomes.submitted) * 100 : 0;
  const rejectedPct =
    outcomes.submitted > 0 ? (outcomes.rejected / outcomes.submitted) * 100 : 0;
  const movedForwardPct =
    outcomes.submitted > 0 ? (outcomes.movedForward / outcomes.submitted) * 100 : 0;

  const maxSourceCount = sources.reduce(
    (max, row) => (row.count > max ? row.count : max),
    0
  );
  const peakCount = series.peak ? series.peak.count : 0;

  const sentReplyPct =
    coverLetters.sent.total > 0
      ? Math.round((coverLetters.sent.responded / coverLetters.sent.total) * 100)
      : 0;
  const notSentReplyPct =
    coverLetters.notSent.total > 0
      ? Math.round((coverLetters.notSent.responded / coverLetters.notSent.total) * 100)
      : 0;

  return (
    <Panel className="p-5 mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6 items-start min-w-0">
        {hasOutcomes && (
          <section className="min-w-0">
            <h2 className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
              Outcomes
            </h2>
            <div className="h-3 w-full flex overflow-hidden rounded-ledger bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]">
              {outcomes.noReply > 0 && (
                <div
                  className="h-full bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]"
                  style={{ width: `${noReplyPct}%` }}
                />
              )}
              {outcomes.rejected > 0 && (
                <div
                  className="h-full bg-[color-mix(in_srgb,var(--ink)_70%,transparent)]"
                  style={{ width: `${rejectedPct}%` }}
                />
              )}
              {outcomes.movedForward > 0 && (
                <div
                  className="h-full bg-ink"
                  style={{ width: `${movedForwardPct}%` }}
                />
              )}
            </div>

            <dl className="grid grid-cols-3 gap-3 mt-3 min-w-0">
              <div className="min-w-0">
                <dd className="font-display text-2xl text-ink tabular-nums leading-none">
                  {outcomes.noReply}
                </dd>
                <dt className="font-label text-xs uppercase tracking-wider text-muted-ink mt-1">
                  No reply
                </dt>
              </div>
              <div className="min-w-0">
                <dd className="font-display text-2xl text-ink tabular-nums leading-none">
                  {outcomes.rejected}
                </dd>
                <dt className="font-label text-xs uppercase tracking-wider text-muted-ink mt-1">
                  Rejected
                </dt>
              </div>
              <div className="min-w-0">
                <dd className="font-display text-2xl text-ink tabular-nums leading-none">
                  {outcomes.movedForward}
                </dd>
                <dt className="font-label text-xs uppercase tracking-wider text-muted-ink mt-1">
                  Moved forward
                </dt>
              </div>
            </dl>

            {replies > 0 && (
              <p className="text-sm text-ink mt-3 break-words">
                {rejectionOfRepliesPct}% of replies were rejections.
              </p>
            )}
            <p className="text-xs text-muted-ink mt-1 break-words">
              Based on each application&apos;s current status; earlier stages are not recorded.
            </p>
          </section>
        )}

        {hasSources && (
          <section className="border-t border-hairline pt-4 lg:border-t-0 lg:pt-0 min-w-0">
            <h2 className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
              Sources
            </h2>
            <div className="overflow-x-auto min-w-0">
              <table className="w-full text-left border-collapse text-sm">
                <caption className="sr-only">Application sources breakdown</caption>
                <thead>
                  <tr className="border-b border-hairline">
                    <th className="py-2 pr-3 font-label text-xs uppercase tracking-wider text-muted-ink font-normal">
                      Source
                    </th>
                    <th className="py-2 px-2 font-label text-xs uppercase tracking-wider text-muted-ink font-normal text-right">
                      Applied
                    </th>
                    <th className="py-2 px-2 font-label text-xs uppercase tracking-wider text-muted-ink font-normal text-right">
                      Replies
                    </th>
                    <th className="py-2 px-2 font-label text-xs uppercase tracking-wider text-muted-ink font-normal text-right whitespace-nowrap">
                      Reply rate
                    </th>
                    <th className="py-2 pl-2 font-label text-xs uppercase tracking-wider text-muted-ink font-normal text-right">
                      Offers
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {sources.map((row, index) => {
                    const volPct =
                      maxSourceCount > 0 ? (row.count / maxSourceCount) * 100 : 0;
                    return (
                      <tr key={`${index}-${row.label}`}>
                        <td className="py-2 pr-3 min-w-[120px]">
                          <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
                            <span className="text-ink font-medium break-words">
                              {row.label}
                            </span>
                            {row.smallSample && (
                              <span className="font-label text-xs text-muted-ink whitespace-nowrap">
                                small sample
                              </span>
                            )}
                          </div>
                          <div className="bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] h-1 rounded-ledger mt-1 overflow-hidden">
                            <div
                              className="bg-ink h-1 rounded-ledger"
                              style={{ width: `${volPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-ink">
                          {row.count}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-ink">
                          {row.responded}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-ink">
                          {Math.round(row.replyRate * 100)}%
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-ink">
                          {row.offers}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {hasActivity && (
          <section className="border-t border-hairline pt-4 min-w-0">
            <h2 className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
              Activity
            </h2>
            <div
              className={
                series.months.length > 12 ? 'overflow-x-auto pb-2 min-w-0' : 'min-w-0'
              }
            >
              <div className="flex items-end gap-1.5 h-32 min-w-0">
                {series.months.map((row) => {
                  const isPeak = series.peak !== null && row.month === series.peak.month;
                  const heightPct =
                    peakCount > 0 ? Math.max(4, Math.round((row.count / peakCount) * 100)) : 0;
                  return (
                    <div
                      key={row.month}
                      className="flex-1 min-w-[26px] h-full flex flex-col items-center justify-end"
                    >
                      {isPeak && (
                        <span className="font-label text-xs text-ink tabular-nums mb-1 leading-none">
                          {row.count}
                        </span>
                      )}
                      {row.count === 0 ? (
                        <div className="w-full h-px bg-hairline" />
                      ) : (
                        <div
                          className="w-full bg-ink rounded-t-ledger"
                          style={{ height: `${heightPct}%` }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-start gap-1.5 mt-1.5">
                {series.months.map((row) => (
                  <span
                    key={row.month}
                    className="flex-1 min-w-[26px] text-center font-label text-xs text-muted-ink"
                  >
                    {row.month.slice(2)}
                  </span>
                ))}
              </div>
            </div>
            {series.peak && (
              <p className="text-xs text-muted-ink mt-2 break-words">
                {series.applicationsPerWeek.toFixed(1)} applications per week (overall), peak{' '}
                {formatMonthYear(series.peak.month)} ({series.peak.count})
                {series.truncated ? '. Showing the latest 60 months.' : ''}
              </p>
            )}
          </section>
        )}

        {hasTech && (
          <section className="border-t border-hairline pt-4 min-w-0">
            <h2 className="font-label text-xs uppercase tracking-widest text-muted-ink mb-3">
              Tech stack
            </h2>
            <ul className="grid gap-2.5 min-w-0">
              {techStack.map((row) => {
                const barPct = Math.max(0, Math.min(100, row.percent));
                return (
                  <li
                    key={row.label}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 items-baseline min-w-0"
                  >
                    <span className="text-sm text-ink font-medium min-w-0 break-words">
                      {row.label}
                    </span>
                    <span className="font-label text-xs text-muted-ink tabular-nums text-right whitespace-nowrap">
                      {row.count} ({Math.round(row.percent)}%)
                    </span>
                    <div className="col-span-2 bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] h-1.5 rounded-ledger overflow-hidden">
                      <div
                        className="bg-ink h-1.5 rounded-ledger"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {hasDetails && (
          <section className="lg:col-span-2 border-t border-hairline pt-4 min-w-0">
            <h2 className="font-label text-xs uppercase tracking-widest text-muted-ink mb-2">
              Application details
            </h2>
            <div className="grid gap-1 text-sm text-ink min-w-0">
              <p className="break-words">
                Average fit: Role{' '}
                <span className="font-mono tabular-nums">
                  {fitSummary.role !== null ? fitSummary.role.toFixed(1) : 'n/a'}
                </span>{' '}
                / Culture{' '}
                <span className="font-mono tabular-nums">
                  {fitSummary.culture !== null ? fitSummary.culture.toFixed(1) : 'n/a'}
                </span>{' '}
                (out of 5)
              </p>
              <p className="break-words">
                Cover letter: Sent: {coverLetters.sent.total} ({coverLetters.sent.responded}{' '}
                replies, {sentReplyPct}%); not sent: {coverLetters.notSent.total} (
                {coverLetters.notSent.responded} replies, {notSentReplyPct}%)
              </p>
            </div>
          </section>
        )}
      </div>
    </Panel>
  );
}
