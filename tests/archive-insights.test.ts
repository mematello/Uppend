import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  ARCHIVE_STATUSES,
  ArchiveInsightItem,
  averageFitSummary,
  coverLetterSplit,
  filterArchiveItems,
  milestones,
  monthlyActivity,
  monthlySeries,
  offers,
  outcomesSplit,
  sortArchiveItems,
  sourceBreakdown,
  statusBreakdown,
  topRejectionReasons,
  topTechStack,
} from '../lib/utils/archive-insights';

describe('archive-insights utils', () => {
  it('contains no zod or react references in archive-insights.ts', () => {
    const filePath = path.resolve(process.cwd(), 'lib/utils/archive-insights.ts');
    const source = fs.readFileSync(filePath, 'utf8');
    expect(source.toLowerCase()).not.toContain('zod');
    expect(source.toLowerCase()).not.toContain('react');
  });

  describe('filterArchiveItems', () => {
    const sample: ArchiveInsightItem[] = [
      { id: '1', company_name: 'Acme Corp', role: 'Frontend Engineer', status: 'applied' },
      { id: '2', company_name: 'Beta Labs', role: 'Backend Developer', status: 'Interview' },
      { id: '3', company_name: 'Gamma Inc', role: 'Fullstack', status: 'rejected' },
    ];

    it('returns all items when query is blank and status is All', () => {
      expect(filterArchiveItems(sample, { query: '   ', status: 'All' })).toHaveLength(3);
    });

    it('filters case-insensitively by trimmed query on company_name and role', () => {
      expect(filterArchiveItems(sample, { query: '  beta ', status: 'All' })).toEqual([
        sample[1],
      ]);
      expect(filterArchiveItems(sample, { query: 'ENGINEER', status: 'All' })).toEqual([
        sample[0],
      ]);
    });

    it('filters by exact lowercase status', () => {
      expect(filterArchiveItems(sample, { query: '', status: 'interview' })).toEqual([
        sample[1],
      ]);
    });

    it('handles empty and malformed items without throwing', () => {
      expect(filterArchiveItems([], { query: 'acme', status: 'All' })).toEqual([]);
      const malformed: ArchiveInsightItem[] = [
        { company_name: 123, role: {}, status: null },
        { company_name: null, role: undefined, status: 456 },
      ];
      expect(filterArchiveItems(malformed, { query: '123', status: 'All' })).toEqual([
        malformed[0],
      ]);
    });
  });

  describe('sortArchiveItems', () => {
    it('does not mutate input and keeps original order when field is null', () => {
      const input: ArchiveInsightItem[] = [
        { id: 'b', company_name: 'Zeta' },
        { id: 'a', company_name: 'Alpha' },
      ];
      const snapshot = [...input];
      const result = sortArchiveItems(input, null, true);
      expect(result).toEqual(input);
      expect(result).not.toBe(input);
      expect(input).toEqual(snapshot);
    });

    it('sorts text fields case-insensitively with null/empty always last in both directions', () => {
      const input: ArchiveInsightItem[] = [
        { id: '1', company_name: '' },
        { id: '2', company_name: 'beta' },
        { id: '3', company_name: null },
        { id: '4', company_name: 'Alpha' },
      ];

      const asc = sortArchiveItems(input, 'company_name', true).map((x) => x.id);
      expect(asc).toEqual(['4', '2', '1', '3']);

      const desc = sortArchiveItems(input, 'company_name', false).map((x) => x.id);
      expect(desc).toEqual(['2', '4', '1', '3']);
    });

    it('sorts role, status, and date_applied with nulls last', () => {
      const input: ArchiveInsightItem[] = [
        { id: '1', role: 'Dev', status: 'offer', date_applied: null },
        { id: '2', role: 'admin', status: 'applied', date_applied: '2026-02-01' },
        { id: '3', role: null, status: '', date_applied: '2026-01-15' },
      ];

      expect(sortArchiveItems(input, 'role', true).map((x) => x.id)).toEqual(['2', '1', '3']);
      expect(sortArchiveItems(input, 'status', false).map((x) => x.id)).toEqual(['1', '2', '3']);
      expect(sortArchiveItems(input, 'date_applied', true).map((x) => x.id)).toEqual([
        '3',
        '2',
        '1',
      ]);
      expect(sortArchiveItems(input, 'date_applied', false).map((x) => x.id)).toEqual([
        '2',
        '3',
        '1',
      ]);
    });

    it('sorts fit using averageFit with nulls last in both directions and ignores non-numbers', () => {
      const input: ArchiveInsightItem[] = [
        { id: '1', role_fit: '5', culture_fit: null },
        { id: '2', role_fit: 4, culture_fit: 5 },
        { id: '3', role_fit: 2, culture_fit: null },
        { id: '4', role_fit: NaN, culture_fit: undefined },
      ];

      expect(sortArchiveItems(input, 'fit', true).map((x) => x.id)).toEqual([
        '3',
        '2',
        '1',
        '4',
      ]);
      expect(sortArchiveItems(input, 'fit', false).map((x) => x.id)).toEqual([
        '2',
        '3',
        '1',
        '4',
      ]);
    });

    it('sorts priority high > medium > low with null/unknown last and preserves stability on ties', () => {
      const input: ArchiveInsightItem[] = [
        { id: 'none', priority: null },
        { id: 'low1', priority: 'low' },
        { id: 'high1', priority: 'HIGH' },
        { id: 'med', priority: 'medium' },
        { id: 'high2', priority: 'high' },
      ];

      expect(sortArchiveItems(input, 'priority', false).map((x) => x.id)).toEqual([
        'high1',
        'high2',
        'med',
        'low1',
        'none',
      ]);
      expect(sortArchiveItems(input, 'priority', true).map((x) => x.id)).toEqual([
        'low1',
        'med',
        'high1',
        'high2',
        'none',
      ]);
    });
  });

  describe('statusBreakdown', () => {
    it('handles empty input', () => {
      const res = statusBreakdown([]);
      expect(res.total).toBe(0);
      expect(res.submittedCount).toBe(0);
      expect(res.respondedCount).toBe(0);
      expect(res.responseRate).toBeNull();
      for (const s of ARCHIVE_STATUSES) {
        expect(res.counts[s]).toBe(0);
      }
      expect(res.counts.other).toBe(0);
    });

    it('computes counts, submittedCount, respondedCount, and responseRate', () => {
      const items: ArchiveInsightItem[] = [
        { status: 'draft' },
        { status: 'withdrawn' },
        { status: 'applied' },
        { status: 'screening' },
        { status: 'interview' },
        { status: 'offer' },
        { status: 'rejected' },
        { status: 'ghosted' },
        { status: 'weird_status' },
        { status: {} },
      ];
      const res = statusBreakdown(items);
      expect(res.total).toBe(10);
      expect(res.counts.draft).toBe(1);
      expect(res.counts.withdrawn).toBe(1);
      expect(res.counts.other).toBe(2);
      expect(res.submittedCount).toBe(8);
      expect(res.respondedCount).toBe(4);
      expect(res.responseRate).toBeCloseTo(0.5);
    });
  });

  describe('offers', () => {
    it('returns company and role for offer items only', () => {
      const res = offers([
        { company_name: ' Acme ', role: ' SWE ', status: 'Offer' },
        { company_name: 'Beta', role: 'PM', status: 'applied' },
      ]);
      expect(res).toEqual([{ company: 'Acme', role: 'SWE' }]);
    });
  });

  describe('sourceBreakdown', () => {
    it('returns empty array for empty input', () => {
      expect(sourceBreakdown([])).toEqual([]);
    });

    it('groups case-insensitively, picks most common casing, merges >6 into Other, and sums percents to 100', () => {
      const items: ArchiveInsightItem[] = [
        { source: 'LinkedIn', status: 'interview' },
        { source: 'linkedin', status: 'applied' },
        { source: 'LinkedIn', status: 'offer' },
        { source: 'Indeed', status: 'rejected' },
        { source: 'Indeed', status: 'applied' },
        { source: '', status: 'applied' },
        { source: '  ', status: 'applied' },
        { source: 'Referral', status: 'offer' },
        { source: 'Wellfound', status: 'applied' },
        { source: 'Glassdoor', status: 'applied' },
        { source: 'Company Site', status: 'screening' },
        { source: 'HN', status: 'applied' },
      ];

      const res = sourceBreakdown(items);
      expect(res).toHaveLength(7);
      expect(res[0]).toMatchObject({
        label: 'LinkedIn',
        count: 3,
        responded: 2,
        offers: 1,
      });
      expect(res.some((r) => r.label === 'Unspecified')).toBe(true);
      const other = res[res.length - 1];
      expect(other.label).toBe('Other sources');
      expect(other.count).toBe(2);
      expect(other.smallSample).toBe(true);
      expect(res[0].replyRate).toBeCloseTo(2 / 3);

      const totalPct = res.reduce((acc, r) => acc + r.percent, 0);
      expect(totalPct).toBeCloseTo(100, 5);
    });

    it('keeps a real source named "Other" separate from the merged "Other sources" bucket and sets smallSample', () => {
      const items: ArchiveInsightItem[] = [
        ...Array.from({ length: 10 }, () => ({ source: 'LinkedIn', status: 'applied' })),
        { source: 'Other', status: 'interview' },
        { source: 'Other', status: 'applied' },
        { source: 'Indeed', status: 'applied' },
        { source: 'Indeed', status: 'applied' },
        { source: 'Referral', status: 'offer' },
        { source: 'Referral', status: 'applied' },
        { source: 'Wellfound', status: 'applied' },
        { source: 'Wellfound', status: 'applied' },
        { source: 'Glassdoor', status: 'applied' },
        { source: 'Glassdoor', status: 'applied' },
        { source: 'HN', status: 'applied' },
        { source: 'Company Site', status: 'rejected' },
      ];

      const res = sourceBreakdown(items);
      expect(res).toHaveLength(7);
      const linkedIn = res.find((r) => r.label === 'LinkedIn');
      expect(linkedIn).toBeDefined();
      expect(linkedIn?.smallSample).toBe(false);
      expect(linkedIn?.replyRate).toBe(0);

      const realOther = res.find((r) => r.label === 'Other');
      expect(realOther).toBeDefined();
      expect(realOther?.count).toBe(2);
      expect(realOther?.replyRate).toBeCloseTo(0.5);
      expect(realOther?.smallSample).toBe(true);

      const merged = res[res.length - 1];
      expect(merged.label).toBe('Other sources');
      expect(merged.count).toBe(2);
      expect(merged.replyRate).toBeCloseTo(0.5);
      expect(merged.smallSample).toBe(true);
    });
  });

  describe('monthlyActivity', () => {
    it('handles empty and unparseable dates', () => {
      expect(monthlyActivity([])).toEqual({
        months: [],
        averagePerWeek: 0,
        dateRange: null,
      });
      expect(
        monthlyActivity([{ date_applied: 'not-a-date', created_at: {} }])
      ).toEqual({
        months: [],
        averagePerWeek: 0,
        dateRange: null,
      });
    });

    it('extracts YYYY-MM from date_applied else created_at, sorts ascending, and calculates averagePerWeek', () => {
      const res = monthlyActivity([
        { date_applied: '2026-03-15' },
        { date_applied: null, created_at: '2026-01-01T10:00:00Z' },
        { date_applied: '2026-02-01' },
      ]);
      expect(res.months).toEqual([
        { month: '2026-01', count: 1 },
        { month: '2026-02', count: 1 },
        { month: '2026-03', count: 1 },
      ]);
      expect(res.dateRange).toEqual({ from: '2026-01', to: '2026-03' });
      expect(res.averagePerWeek).toBeGreaterThan(0);
    });
  });

  describe('averageFitSummary', () => {
    it('ignores non-numbers and returns null when none present', () => {
      expect(averageFitSummary([])).toEqual({ role: null, culture: null });
      expect(
        averageFitSummary([
          { role_fit: '5', culture_fit: null },
          { role_fit: 4, culture_fit: 3 },
          { role_fit: 2, culture_fit: {} },
        ])
      ).toEqual({ role: 3, culture: 3 });
    });
  });

  describe('topTechStack and topRejectionReasons', () => {
    it('handles malformed arrays and aggregates case-insensitively with most common casing', () => {
      const items: ArchiveInsightItem[] = [
        { tech_stack: ['React', 'TypeScript', ''], rejection_reason: '  No feedback ' },
        { tech_stack: ['react', 'Node.js'], rejection_reason: 'no feedback' },
        { tech_stack: ['React'], rejection_reason: 'Overqualified' },
        { tech_stack: null, rejection_reason: null },
        { tech_stack: 'not-an-array', rejection_reason: {} },
      ];

      expect(topTechStack(items, 2)).toEqual([
        { label: 'React', count: 3, percent: 60 },
        { label: 'Node.js', count: 1, percent: 20 },
      ]);
      expect(topTechStack([], 5)).toEqual([]);
      expect(topRejectionReasons(items, 5)).toEqual([
        { label: 'No feedback', count: 2 },
        { label: 'Overqualified', count: 1 },
      ]);
    });
  });

  describe('outcomesSplit', () => {
    it('handles empty input', () => {
      expect(outcomesSplit([])).toEqual({
        total: 0,
        submitted: 0,
        noReply: 0,
        rejected: 0,
        movedForward: 0,
      });
    });

    it('computes outcomes and maintains noReply + rejected + movedForward === submitted', () => {
      const items: ArchiveInsightItem[] = [
        { status: 'draft' },
        { status: 'withdrawn' },
        { status: 'applied' },
        { status: 'ghosted' },
        { status: 'unknown_status' },
        { status: null },
        { status: 'rejected' },
        { status: 'screening' },
        { status: 'interview' },
        { status: 'offer' },
      ];
      const res = outcomesSplit(items);
      expect(res.total).toBe(10);
      expect(res.submitted).toBe(8);
      expect(res.rejected).toBe(1);
      expect(res.movedForward).toBe(3);
      expect(res.noReply).toBe(4);
      expect(res.noReply + res.rejected + res.movedForward).toBe(res.submitted);
    });
  });

  describe('milestones', () => {
    it('returns empty arrays for empty input', () => {
      expect(milestones([])).toEqual({
        offers: [],
        interviews: [],
        screenings: [],
      });
    });

    it('groups offers, interviews, screenings and sorts dateApplied descending with nulls last', () => {
      const items: ArchiveInsightItem[] = [
        { company_name: 'A', role: 'R1', status: 'offer', date_applied: null, source: '' },
        { company_name: 'B', role: 'R2', status: 'offer', date_applied: '2026-02-10', source: 'LinkedIn' },
        { company_name: 'C', role: 'R3', status: 'offer', date_applied: '2026-03-01', source: null },
        { company_name: 'D', role: 'R4', status: 'interview', date_applied: '2026-01-15', source: 'Referral' },
        { company_name: 'E', role: 'R5', status: 'screening', date_applied: null, source: {} },
        { company_name: 'F', role: 'R6', status: 'applied', date_applied: '2026-04-01' },
      ];
      const res = milestones(items);
      expect(res.offers).toEqual([
        { company: 'C', role: 'R3', dateApplied: '2026-03-01', source: null },
        { company: 'B', role: 'R2', dateApplied: '2026-02-10', source: 'LinkedIn' },
        { company: 'A', role: 'R1', dateApplied: null, source: null },
      ]);
      expect(res.interviews).toEqual([
        { company: 'D', role: 'R4', dateApplied: '2026-01-15', source: 'Referral' },
      ]);
      expect(res.screenings).toEqual([
        { company: 'E', role: 'R5', dateApplied: null, source: null },
      ]);
    });

    it('normalizes ISO timestamps to YYYY-MM-DD and turns malformed dates into null sorted last', () => {
      const items: ArchiveInsightItem[] = [
        { company_name: 'A', role: 'R1', status: 'offer', date_applied: 'Dec 5' },
        { company_name: 'B', role: 'R2', status: 'offer', date_applied: '2026-03-01T10:00:00Z' },
        { company_name: 'C', role: 'R3', status: 'offer', date_applied: 'garbage' },
        { company_name: 'D', role: 'R4', status: 'offer', date_applied: 20260301 },
        { company_name: 'E', role: 'R5', status: 'offer', date_applied: '2026-04-15' },
      ];
      const res = milestones(items);
      expect(res.offers).toEqual([
        { company: 'E', role: 'R5', dateApplied: '2026-04-15', source: null },
        { company: 'B', role: 'R2', dateApplied: '2026-03-01', source: null },
        { company: 'A', role: 'R1', dateApplied: null, source: null },
        { company: 'C', role: 'R3', dateApplied: null, source: null },
        { company: 'D', role: 'R4', dateApplied: null, source: null },
      ]);
    });
  });

  describe('monthlySeries', () => {
    it('handles empty and unparseable input', () => {
      expect(monthlySeries([])).toEqual({
        months: [],
        peak: null,
        applicationsPerWeek: 0,
        dateRange: null,
        truncated: false,
      });
      expect(monthlySeries([{ date_applied: 'invalid', created_at: null }])).toEqual({
        months: [],
        peak: null,
        applicationsPerWeek: 0,
        dateRange: null,
        truncated: false,
      });
    });

    it('zero-fills gaps between earliest and latest month and computes peak without changing monthlyActivity', () => {
      const items: ArchiveInsightItem[] = [
        { date_applied: '2026-01-10' },
        { date_applied: '2026-04-05' },
        { date_applied: '2026-04-20' },
      ];
      const series = monthlySeries(items);
      expect(series.months).toEqual([
        { month: '2026-01', count: 1 },
        { month: '2026-02', count: 0 },
        { month: '2026-03', count: 0 },
        { month: '2026-04', count: 2 },
      ]);
      expect(series.peak).toEqual({ month: '2026-04', count: 2 });
      expect(series.dateRange).toEqual({ from: '2026-01', to: '2026-04' });
      expect(series.applicationsPerWeek).toBeGreaterThan(0);
      expect(series.truncated).toBe(false);

      const legacy = monthlyActivity(items);
      expect(legacy.months).toEqual([
        { month: '2026-01', count: 1 },
        { month: '2026-04', count: 2 },
      ]);
    });

    it('truncates to the latest 60 months when span exceeds 60 months', () => {
      const items: ArchiveInsightItem[] = [
        { date_applied: '2018-01-01' },
        { date_applied: '2026-06-01' },
      ];
      const res = monthlySeries(items);
      expect(res.truncated).toBe(true);
      expect(res.months).toHaveLength(60);
      expect(res.months[0].month).toBe('2021-07');
      expect(res.months[res.months.length - 1].month).toBe('2026-06');
      expect(res.dateRange).toEqual({ from: '2021-07', to: '2026-06' });
      expect(res.peak).toEqual({ month: '2026-06', count: 1 });
    });
  });

  describe('coverLetterSplit', () => {
    it('splits strictly on cover_letter_sent === true and counts responded statuses', () => {
      const res = coverLetterSplit([
        { cover_letter_sent: true, status: 'interview' },
        { cover_letter_sent: true, status: 'applied' },
        { cover_letter_sent: false, status: 'offer' },
        { cover_letter_sent: 'true', status: 'rejected' },
        { cover_letter_sent: null, status: 'draft' },
      ]);

      expect(res).toEqual({
        sent: { total: 2, responded: 1 },
        notSent: { total: 3, responded: 2 },
      });
    });
  });
});
