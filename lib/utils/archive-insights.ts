import { compareNullsLast, fitValue } from './ledger-format';

export const ARCHIVE_STATUSES = [
  'draft',
  'applied',
  'screening',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'ghosted',
] as const;

export type ArchiveStatus = (typeof ARCHIVE_STATUSES)[number];
export type ArchiveStatusBucket = ArchiveStatus | 'other';
export type ArchiveSortField =
  | 'company_name'
  | 'role'
  | 'status'
  | 'date_applied'
  | 'fit'
  | 'priority';

export interface ArchiveInsightItem {
  id?: unknown;
  company_name?: unknown;
  role?: unknown;
  status?: unknown;
  date_applied?: unknown;
  created_at?: unknown;
  role_fit?: unknown;
  culture_fit?: unknown;
  priority?: unknown;
  source?: unknown;
  tech_stack?: unknown;
  rejection_reason?: unknown;
  cover_letter_sent?: unknown;
}

export interface StatusBreakdownResult {
  total: number;
  counts: Record<ArchiveStatusBucket, number>;
  submittedCount: number;
  respondedCount: number;
  responseRate: number | null;
}

export interface OfferSummary {
  company: string;
  role: string;
}

export interface SourceBreakdownRow {
  label: string;
  count: number;
  percent: number;
  responded: number;
  offers: number;
  replyRate: number;
  smallSample: boolean;
}

export interface MonthlyActivityRow {
  month: string;
  count: number;
}

export interface MonthlyActivityResult {
  months: MonthlyActivityRow[];
  averagePerWeek: number;
  dateRange: { from: string; to: string } | null;
}

export interface MonthlySeriesResult {
  months: MonthlyActivityRow[];
  peak: MonthlyActivityRow | null;
  applicationsPerWeek: number;
  dateRange: { from: string; to: string } | null;
  truncated: boolean;
}

export interface OutcomesSplitResult {
  total: number;
  submitted: number;
  noReply: number;
  rejected: number;
  movedForward: number;
}

export interface MilestoneEntry {
  company: string;
  role: string;
  dateApplied: string | null;
  source: string | null;
}

export interface MilestonesResult {
  offers: MilestoneEntry[];
  interviews: MilestoneEntry[];
  screenings: MilestoneEntry[];
}

export interface FitSummaryResult {
  role: number | null;
  culture: number | null;
}

export interface LabelCountRow {
  label: string;
  count: number;
}

export interface TechStackRow extends LabelCountRow {
  percent: number;
}

export interface CoverLetterSplitResult {
  sent: { total: number; responded: number };
  notSent: { total: number; responded: number };
}

const ARCHIVE_STATUS_SET = new Set<string>(ARCHIVE_STATUSES);
const RESPONDED_STATUS_SET = new Set<string>(['screening', 'interview', 'offer', 'rejected']);
const PRIORITY_RANK: Record<string, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function coerceText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function coerceFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeStatus(value: unknown): string {
  return coerceText(value).toLowerCase();
}

function isRespondedStatus(status: string): boolean {
  return RESPONDED_STATUS_SET.has(status);
}

function compareTextNullsLast(a: string, b: string, asc: boolean): number {
  const emptyA = a.length === 0;
  const emptyB = b.length === 0;
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;
  if (a === b) return 0;
  if (a < b) return asc ? -1 : 1;
  return asc ? 1 : -1;
}

function pickMostCommonCasing(variants: Map<string, number>): string {
  let bestLabel = '';
  let bestCount = -1;
  for (const [label, count] of variants.entries()) {
    if (count > bestCount) {
      bestLabel = label;
      bestCount = count;
    }
  }
  return bestLabel;
}

function parseLeadingYearMonth(value: unknown): { month: string; ms: number } | null {
  const text = coerceText(value);
  const fullMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return {
        month: `${fullMatch[1]}-${fullMatch[2]}`,
        ms: Date.UTC(year, month - 1, day),
      };
    }
    return null;
  }

  const monthMatch = /^(\d{4})-(\d{2})/.exec(text);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const month = Number(monthMatch[2]);
    if (month >= 1 && month <= 12) {
      return {
        month: `${monthMatch[1]}-${monthMatch[2]}`,
        ms: Date.UTC(year, month - 1, 1),
      };
    }
  }

  return null;
}

export function filterArchiveItems<T extends ArchiveInsightItem>(
  items: readonly T[],
  { query, status }: { query?: string; status?: string }
): T[] {
  const trimmedQuery = coerceText(query).toLowerCase();
  const normalizedFilterStatus = coerceText(status);
  const filterByStatus =
    normalizedFilterStatus.length > 0 && normalizedFilterStatus !== 'All';
  const targetStatus = normalizedFilterStatus.toLowerCase();

  return items.filter((item) => {
    if (filterByStatus && normalizeStatus(item.status) !== targetStatus) {
      return false;
    }
    if (trimmedQuery.length > 0) {
      const company = coerceText(item.company_name).toLowerCase();
      const role = coerceText(item.role).toLowerCase();
      if (!company.includes(trimmedQuery) && !role.includes(trimmedQuery)) {
        return false;
      }
    }
    return true;
  });
}

export function sortArchiveItems<T extends ArchiveInsightItem>(
  items: readonly T[],
  field: ArchiveSortField | null,
  asc: boolean
): T[] {
  const copy = [...items];
  if (!field) return copy;

  return copy.sort((a, b) => {
    if (field === 'fit') {
      const fitA = fitValue(
        coerceFiniteNumber(a.role_fit),
        coerceFiniteNumber(a.culture_fit)
      );
      const fitB = fitValue(
        coerceFiniteNumber(b.role_fit),
        coerceFiniteNumber(b.culture_fit)
      );
      return compareNullsLast(fitA, fitB, asc);
    }

    if (field === 'priority') {
      const pA = PRIORITY_RANK[coerceText(a.priority).toLowerCase()] ?? null;
      const pB = PRIORITY_RANK[coerceText(b.priority).toLowerCase()] ?? null;
      return compareNullsLast(pA, pB, asc);
    }

    const valA =
      field === 'date_applied'
        ? coerceText(a.date_applied)
        : coerceText(a[field]).toLowerCase();
    const valB =
      field === 'date_applied'
        ? coerceText(b.date_applied)
        : coerceText(b[field]).toLowerCase();

    return compareTextNullsLast(valA, valB, asc);
  });
}

export function statusBreakdown(items: readonly ArchiveInsightItem[]): StatusBreakdownResult {
  const counts: Record<ArchiveStatusBucket, number> = {
    draft: 0,
    applied: 0,
    screening: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
    withdrawn: 0,
    ghosted: 0,
    other: 0,
  };

  let respondedCount = 0;

  for (const item of items) {
    const status = normalizeStatus(item.status);
    if (ARCHIVE_STATUS_SET.has(status)) {
      counts[status as ArchiveStatus] += 1;
    } else {
      counts.other += 1;
    }
    if (isRespondedStatus(status)) {
      respondedCount += 1;
    }
  }

  const total = items.length;
  const submittedCount = total - counts.draft - counts.withdrawn;
  const responseRate = submittedCount > 0 ? respondedCount / submittedCount : null;

  return {
    total,
    counts,
    submittedCount,
    respondedCount,
    responseRate,
  };
}

export function offers(items: readonly ArchiveInsightItem[]): OfferSummary[] {
  const result: OfferSummary[] = [];
  for (const item of items) {
    if (normalizeStatus(item.status) === 'offer') {
      result.push({
        company: coerceText(item.company_name),
        role: coerceText(item.role),
      });
    }
  }
  return result;
}

export function sourceBreakdown(items: readonly ArchiveInsightItem[]): SourceBreakdownRow[] {
  const total = items.length;
  if (total === 0) return [];

  const groups = new Map<
    string,
    {
      variants: Map<string, number>;
      count: number;
      responded: number;
      offers: number;
    }
  >();

  for (const item of items) {
    const raw = coerceText(item.source);
    const display = raw.length > 0 ? raw : 'Unspecified';
    const key = display.toLowerCase();
    const status = normalizeStatus(item.status);

    let entry = groups.get(key);
    if (!entry) {
      entry = {
        variants: new Map(),
        count: 0,
        responded: 0,
        offers: 0,
      };
      groups.set(key, entry);
    }

    entry.variants.set(display, (entry.variants.get(display) ?? 0) + 1);
    entry.count += 1;
    if (isRespondedStatus(status)) entry.responded += 1;
    if (status === 'offer') entry.offers += 1;
  }

  const sorted: SourceBreakdownRow[] = Array.from(groups.values())
    .map((entry) => ({
      label: pickMostCommonCasing(entry.variants),
      count: entry.count,
      percent: (entry.count / total) * 100,
      responded: entry.responded,
      offers: entry.offers,
      replyRate: entry.count > 0 ? entry.responded / entry.count : 0,
      smallSample: entry.count < 10,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  if (sorted.length <= 6) {
    return sorted;
  }

  const topSix = sorted.slice(0, 6);
  const rest = sorted.slice(6);
  const otherCount = rest.reduce((acc, r) => acc + r.count, 0);
  const otherResponded = rest.reduce((acc, r) => acc + r.responded, 0);
  const otherOffers = rest.reduce((acc, r) => acc + r.offers, 0);

  return [
    ...topSix,
    {
      label: 'Other sources',
      count: otherCount,
      percent: (otherCount / total) * 100,
      responded: otherResponded,
      offers: otherOffers,
      replyRate: otherCount > 0 ? otherResponded / otherCount : 0,
      smallSample: otherCount < 10,
    },
  ];
}

export function monthlyActivity(items: readonly ArchiveInsightItem[]): MonthlyActivityResult {
  const monthCounts = new Map<string, number>();
  let totalDated = 0;
  let earliestMs = Infinity;
  let latestMs = -Infinity;

  for (const item of items) {
    const parsed =
      parseLeadingYearMonth(item.date_applied) ?? parseLeadingYearMonth(item.created_at);
    if (!parsed) continue;

    totalDated += 1;
    monthCounts.set(parsed.month, (monthCounts.get(parsed.month) ?? 0) + 1);
    if (parsed.ms < earliestMs) earliestMs = parsed.ms;
    if (parsed.ms > latestMs) latestMs = parsed.ms;
  }

  if (totalDated === 0) {
    return {
      months: [],
      averagePerWeek: 0,
      dateRange: null,
    };
  }

  const months: MonthlyActivityRow[] = Array.from(monthCounts.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([month, count]) => ({ month, count }));

  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const weeks = Math.max(1, Math.ceil((latestMs - earliestMs) / weekMs));

  return {
    months,
    averagePerWeek: totalDated / weeks,
    dateRange: {
      from: months[0].month,
      to: months[months.length - 1].month,
    },
  };
}

export function outcomesSplit(items: readonly ArchiveInsightItem[]): OutcomesSplitResult {
  const breakdown = statusBreakdown(items);
  const rejected = breakdown.counts.rejected;
  const movedForward =
    breakdown.counts.screening + breakdown.counts.interview + breakdown.counts.offer;
  const noReply = breakdown.submittedCount - rejected - movedForward;

  return {
    total: breakdown.total,
    submitted: breakdown.submittedCount,
    noReply,
    rejected,
    movedForward,
  };
}

export function milestones(items: readonly ArchiveInsightItem[]): MilestonesResult {
  const offerEntries: MilestoneEntry[] = [];
  const interviewEntries: MilestoneEntry[] = [];
  const screeningEntries: MilestoneEntry[] = [];

  for (const item of items) {
    const status = normalizeStatus(item.status);
    if (status !== 'offer' && status !== 'interview' && status !== 'screening') {
      continue;
    }

    const rawDate = coerceText(item.date_applied);
    const dateApplied = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : null;
    const rawSource = coerceText(item.source);
    const entry: MilestoneEntry = {
      company: coerceText(item.company_name),
      role: coerceText(item.role),
      dateApplied,
      source: rawSource.length > 0 ? rawSource : null,
    };

    if (status === 'offer') offerEntries.push(entry);
    else if (status === 'interview') interviewEntries.push(entry);
    else screeningEntries.push(entry);
  }

  const byDateDescNullsLast = (a: MilestoneEntry, b: MilestoneEntry) =>
    compareTextNullsLast(a.dateApplied ?? '', b.dateApplied ?? '', false);

  return {
    offers: offerEntries.sort(byDateDescNullsLast),
    interviews: interviewEntries.sort(byDateDescNullsLast),
    screenings: screeningEntries.sort(byDateDescNullsLast),
  };
}

export function monthlySeries(items: readonly ArchiveInsightItem[]): MonthlySeriesResult {
  const MAX_MONTHS = 60;
  const monthCounts = new Map<string, number>();
  let totalDated = 0;
  let earliestMs = Infinity;
  let latestMs = -Infinity;
  let earliestMonthNum = Infinity;
  let latestMonthNum = -Infinity;

  for (const item of items) {
    const parsed =
      parseLeadingYearMonth(item.date_applied) ?? parseLeadingYearMonth(item.created_at);
    if (!parsed) continue;

    totalDated += 1;
    monthCounts.set(parsed.month, (monthCounts.get(parsed.month) ?? 0) + 1);
    if (parsed.ms < earliestMs) earliestMs = parsed.ms;
    if (parsed.ms > latestMs) latestMs = parsed.ms;

    const [yStr, mStr] = parsed.month.split('-');
    const monthIndex = Number(yStr) * 12 + (Number(mStr) - 1);
    if (monthIndex < earliestMonthNum) earliestMonthNum = monthIndex;
    if (monthIndex > latestMonthNum) latestMonthNum = monthIndex;
  }

  if (totalDated === 0) {
    return {
      months: [],
      peak: null,
      applicationsPerWeek: 0,
      dateRange: null,
      truncated: false,
    };
  }

  const spanMonths = latestMonthNum - earliestMonthNum + 1;
  const truncated = spanMonths > MAX_MONTHS;
  const startMonthNum = truncated ? latestMonthNum - MAX_MONTHS + 1 : earliestMonthNum;

  const months: MonthlyActivityRow[] = [];
  for (let idx = startMonthNum; idx <= latestMonthNum; idx += 1) {
    const year = Math.floor(idx / 12);
    const month = (idx % 12) + 1;
    const key = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    months.push({
      month: key,
      count: monthCounts.get(key) ?? 0,
    });
  }

  let peak: MonthlyActivityRow | null = null;
  for (const row of months) {
    if (!peak || row.count > peak.count) {
      peak = row;
    }
  }

  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const weeks = Math.max(1, Math.ceil((latestMs - earliestMs) / weekMs));

  return {
    months,
    peak,
    applicationsPerWeek: totalDated / weeks,
    dateRange: {
      from: months[0].month,
      to: months[months.length - 1].month,
    },
    truncated,
  };
}

export function averageFitSummary(items: readonly ArchiveInsightItem[]): FitSummaryResult {
  let roleSum = 0;
  let roleCount = 0;
  let cultureSum = 0;
  let cultureCount = 0;

  for (const item of items) {
    const roleFit = coerceFiniteNumber(item.role_fit);
    if (roleFit !== null) {
      roleSum += roleFit;
      roleCount += 1;
    }
    const cultureFit = coerceFiniteNumber(item.culture_fit);
    if (cultureFit !== null) {
      cultureSum += cultureFit;
      cultureCount += 1;
    }
  }

  return {
    role: roleCount > 0 ? roleSum / roleCount : null,
    culture: cultureCount > 0 ? cultureSum / cultureCount : null,
  };
}

export function topTechStack(
  items: readonly ArchiveInsightItem[],
  limit = 10
): TechStackRow[] {
  const total = items.length;
  const groups = new Map<string, { variants: Map<string, number>; count: number }>();

  for (const item of items) {
    if (!Array.isArray(item.tech_stack)) continue;
    for (const rawTech of item.tech_stack) {
      const label = coerceText(rawTech);
      if (!label) continue;
      const key = label.toLowerCase();
      let entry = groups.get(key);
      if (!entry) {
        entry = { variants: new Map(), count: 0 };
        groups.set(key, entry);
      }
      entry.variants.set(label, (entry.variants.get(label) ?? 0) + 1);
      entry.count += 1;
    }
  }

  return Array.from(groups.values())
    .map((entry) => ({
      label: pickMostCommonCasing(entry.variants),
      count: entry.count,
      percent: total > 0 ? (entry.count / total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, Math.max(0, limit));
}

export function topRejectionReasons(
  items: readonly ArchiveInsightItem[],
  limit = 5
): LabelCountRow[] {
  const groups = new Map<string, { variants: Map<string, number>; count: number }>();

  for (const item of items) {
    const label = coerceText(item.rejection_reason);
    if (!label) continue;
    const key = label.toLowerCase();
    let entry = groups.get(key);
    if (!entry) {
      entry = { variants: new Map(), count: 0 };
      groups.set(key, entry);
    }
    entry.variants.set(label, (entry.variants.get(label) ?? 0) + 1);
    entry.count += 1;
  }

  return Array.from(groups.values())
    .map((entry) => ({
      label: pickMostCommonCasing(entry.variants),
      count: entry.count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, Math.max(0, limit));
}

export function coverLetterSplit(
  items: readonly ArchiveInsightItem[]
): CoverLetterSplitResult {
  const result: CoverLetterSplitResult = {
    sent: { total: 0, responded: 0 },
    notSent: { total: 0, responded: 0 },
  };

  for (const item of items) {
    const bucket = item.cover_letter_sent === true ? result.sent : result.notSent;
    bucket.total += 1;
    if (isRespondedStatus(normalizeStatus(item.status))) {
      bucket.responded += 1;
    }
  }

  return result;
}
