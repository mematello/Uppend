'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, RotateCcw, Search, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../../components/ui/PageHeader';
import { Panel } from '../../../../components/ui/Panel';
import { Chip } from '../../../../components/ui/Chip';
import { Alert } from '../../../../components/ui/Alert';
import { Field } from '../../../../components/ui/Field';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { ArchiveSummary } from '../../../../components/ArchiveSummary';
import { ApplicationArchive, RestoreResult } from '../../../../lib/types';
import { deleteArchive, fetchArchiveById, restoreArchive } from '../../../../lib/data-source';
import ArchiveDetailSkeleton from './ArchiveDetailSkeleton';
import { averageFit, formatMonthDay } from '../../../../lib/utils/ledger-format';
import { safeExternalUrl } from '../../../../lib/utils/safe-url';
import { STATUS_CHIP, statusLabel } from '../../../../lib/utils/status-chip';
import {
  ARCHIVE_STATUSES,
  ArchiveInsightItem,
  ArchiveSortField,
  filterArchiveItems,
  sortArchiveItems,
} from '../../../../lib/utils/archive-insights';

const PRIORITY_BADGE: Record<string, string> = {
  high: 'border border-ink text-ink font-semibold',
  medium: 'border border-field-border text-ink',
  low: 'border border-hairline text-muted-ink',
};

const SORT_COLUMNS: { field: ArchiveSortField; label: string; widthClass: string; defaultAsc: boolean }[] = [
  { field: 'company_name', label: 'Company', widthClass: 'w-[24%]', defaultAsc: true },
  { field: 'role', label: 'Role', widthClass: 'w-[24%]', defaultAsc: true },
  { field: 'status', label: 'Status', widthClass: 'w-[14%]', defaultAsc: true },
  { field: 'date_applied', label: 'Applied', widthClass: 'w-[12%]', defaultAsc: false },
  { field: 'fit', label: 'Fit', widthClass: 'w-[8%]', defaultAsc: false },
  { field: 'priority', label: 'Priority', widthClass: 'w-[10%]', defaultAsc: false },
];

type KeyedArchiveItem = ArchiveInsightItem & Record<string, unknown> & { __rowKey: string };

function asText(value: unknown, fallback = '\u2014'): string {
  const s = String(value ?? '').trim();
  return s.length > 0 ? s : fallback;
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && !Number.isNaN(value) ? value : null;
}

export default function ArchiveDetailClient({
  isLocal,
  archiveId,
}: {
  isLocal: boolean;
  archiveId: string;
}) {
  const router = useRouter();
  const [archive, setArchive] = useState<ApplicationArchive | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(!isLocal);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortField, setSortField] = useState<ArchiveSortField | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [activeTab, setActiveTab] = useState<'applications' | 'insights'>('applications');
  const isRestoringRef = useRef(false);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const applicationsTabRef = useRef<HTMLButtonElement | null>(null);
  const insightsTabRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isLocal) return;

    let active = true;
    setIsLoading(true);
    setError(null);
    setNotFound(false);

    fetchArchiveById(!isLocal, archiveId)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setNotFound(true);
        } else {
          setArchive(data);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load archive');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isLocal, archiveId]);

  const toggleExpand = (rowKey: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) {
        next.delete(rowKey);
      } else {
        next.add(rowKey);
      }
      return next;
    });
  };

  const handleConfirmDelete = async () => {
    if (!archive) return;
    setShowDeleteConfirm(false);
    setIsDeleting(true);
    setError(null);

    try {
      await deleteArchive(!isLocal, archive.id);
      router.push('/archives');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete archive');
      setIsDeleting(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!archive || isRestoringRef.current) return;
    setShowRestoreConfirm(false);
    isRestoringRef.current = true;
    setIsRestoring(true);
    setError(null);
    setRestoreResult(null);

    try {
      const result = await restoreArchive(!isLocal, archive.id);
      setRestoreResult(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to restore archive');
    } finally {
      isRestoringRef.current = false;
      setIsRestoring(false);
    }
  };

  const items = useMemo(
    () => (archive && Array.isArray(archive.items) ? archive.items : []),
    [archive]
  );

  const keyedItems = useMemo<KeyedArchiveItem[]>(
    () =>
      items.map((rawItem, idx) => {
        const item =
          rawItem && typeof rawItem === 'object'
            ? (rawItem as unknown as Record<string, unknown>)
            : {};
        return {
          ...item,
          __rowKey: `${String(item.id ?? 'row')}-${idx}`,
        };
      }),
    [items]
  );

  const displayedItems = useMemo(() => {
    const filtered = filterArchiveItems(keyedItems, {
      query: searchQuery,
      status: statusFilter,
    });
    return sortArchiveItems(filtered, sortField, sortAsc);
  }, [keyedItems, searchQuery, statusFilter, sortField, sortAsc]);

  if (isLocal) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        <Link
          href="/archives"
          className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>

        <PageHeader eyebrow="05 / ARCHIVES" title="Archive" />

        <Alert tone="default">
          Archives need an account for now. Local Mode support is coming.{' '}
          <Link href="/login" className="link-ink font-medium">
            Log in
          </Link>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return <ArchiveDetailSkeleton />;
  }

  if (notFound) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        <Link
          href="/archives"
          className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>
        <PageHeader eyebrow="05 / ARCHIVES" title="Archive not found" />
        <p className="text-sm text-muted-ink">
          Archive not found.{' '}
          <Link href="/archives" className="link-ink font-medium">
            Back to archives
          </Link>
        </p>
      </div>
    );
  }

  if (!archive) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        <Link
          href="/archives"
          className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>
        <PageHeader eyebrow="05 / ARCHIVES" title="Archive" />
        {error && (
          <p role="status" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  const archivedDate = new Date(archive.created_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const hasActiveFilter = searchQuery.trim().length > 0 || statusFilter !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
  };

  const handleSort = (field: ArchiveSortField, defaultAsc: boolean) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(defaultAsc);
    }
  };

  const handleActivateStatus = () => {
    setActiveTab('applications');
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';
      toolbarRef.current?.scrollIntoView({ block: 'start', behavior });
    });
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    current: 'applications' | 'insights'
  ) => {
    let next: 'applications' | 'insights' | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      next = current === 'applications' ? 'insights' : 'applications';
    } else if (e.key === 'Home') {
      next = 'applications';
    } else if (e.key === 'End') {
      next = 'insights';
    }
    if (next) {
      e.preventDefault();
      setActiveTab(next);
      if (next === 'applications') {
        applicationsTabRef.current?.focus();
      } else {
        insightsTabRef.current?.focus();
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
      <Link
        href="/archives"
        className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4"
        aria-label="Back"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      </Link>

      <PageHeader
        eyebrow="05 / ARCHIVES"
        title={asText(archive.name, 'Untitled archive')}
        className="mb-2"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isRestoring || isDeleting}
              onClick={() => setShowRestoreConfirm(true)}
              className="btn-secondary min-h-[44px] px-4 rounded-ledger text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {isRestoring ? 'Restoring...' : 'Restore'}
            </button>
            <button
              type="button"
              disabled={isDeleting || isRestoring}
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-ledger border border-red-700 dark:border-red-500 bg-transparent text-sm font-medium text-red-700 dark:text-red-400 hover:bg-row-hover focus-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        }
      />

      <p className="font-label text-xs uppercase tracking-wider text-muted-ink mb-6">
        {archive.item_count} applications archived on {archivedDate}
      </p>

      {restoreResult && (
        <p role="status" className="text-sm text-ink mb-4">
          Restored {restoreResult.inserted}, skipped {restoreResult.skipped}.{' '}
          <Link href="/dashboard" className="link-ink font-medium">
            Go to dashboard
          </Link>
        </p>
      )}

      {error && (
        <p role="status" className="text-sm text-red-700 dark:text-red-400 mb-4">
          {error}
        </p>
      )}

      <ArchiveSummary
        items={keyedItems}
        activeStatus={statusFilter}
        onSelectStatus={setStatusFilter}
        onActivate={handleActivateStatus}
      />

      <div
        role="tablist"
        aria-label="Archive views"
        className="flex items-center gap-2 border-b border-hairline mb-4"
      >
        <button
          ref={applicationsTabRef}
          id="archive-tab-applications"
          type="button"
          role="tab"
          aria-selected={activeTab === 'applications'}
          aria-controls="archive-panel-applications"
          tabIndex={activeTab === 'applications' ? 0 : -1}
          onClick={() => setActiveTab('applications')}
          onKeyDown={(e) => handleTabKeyDown(e, 'applications')}
          className={`min-h-[44px] px-4 py-2 font-label text-xs uppercase tracking-wider border-b-2 -mb-px transition-colors focus-ink ${
            activeTab === 'applications'
              ? 'border-ink text-ink'
              : 'border-transparent text-muted-ink hover:text-ink'
          }`}
        >
          Applications
        </button>
        <button
          ref={insightsTabRef}
          id="archive-tab-insights"
          type="button"
          role="tab"
          aria-selected={activeTab === 'insights'}
          aria-controls="archive-panel-insights"
          tabIndex={activeTab === 'insights' ? 0 : -1}
          onClick={() => setActiveTab('insights')}
          onKeyDown={(e) => handleTabKeyDown(e, 'insights')}
          className={`min-h-[44px] px-4 py-2 font-label text-xs uppercase tracking-wider border-b-2 -mb-px transition-colors focus-ink ${
            activeTab === 'insights'
              ? 'border-ink text-ink'
              : 'border-transparent text-muted-ink hover:text-ink'
          }`}
        >
          Insights
        </button>
      </div>

      {activeTab === 'applications' ? (
        <div
          id="archive-panel-applications"
          role="tabpanel"
          aria-labelledby="archive-tab-applications"
        >
      <div ref={toolbarRef}>
      <Panel className="p-4 mb-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
            <div className="w-full sm:w-72">
              <Field
                variant="input"
                type="text"
                placeholder="Search company or role..."
                aria-label="Search applications"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="h-4 w-4" aria-hidden="true" />}
              />
            </div>
            <div className="w-full sm:w-44">
              <Field
                variant="select"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All statuses</option>
                {ARCHIVE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel(status)}
                  </option>
                ))}
              </Field>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-2">
            <span className="font-label text-xs uppercase tracking-wider text-muted-ink">
              Showing {displayedItems.length} of {keyedItems.length}
            </span>
            {statusFilter !== 'All' && (
              <button
                type="button"
                aria-label="Clear status filter"
                onClick={() => setStatusFilter('All')}
                className="min-h-[44px] px-2.5 rounded-ledger border border-hairline bg-paper font-label text-xs uppercase tracking-wider text-ink hover:bg-row-hover focus-ink inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Status: {statusLabel(statusFilter)}</span>
                <span aria-hidden="true">x</span>
              </button>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-secondary min-h-[44px] px-3 rounded-ledger text-xs font-label uppercase tracking-wider whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="flex md:hidden items-center gap-2 mt-3 pt-3 border-t border-hairline">
          <div className="flex-1 min-w-0">
            <Field
              variant="select"
              aria-label="Sort by"
              value={sortField ?? ''}
              onChange={(e) => {
                const value = e.target.value;
                if (!value) {
                  setSortField(null);
                  setSortAsc(true);
                  return;
                }
                const nextField = value as ArchiveSortField;
                const col = SORT_COLUMNS.find((c) => c.field === nextField);
                setSortField(nextField);
                setSortAsc(col ? col.defaultAsc : true);
              }}
            >
              <option value="">Sort by: Stored order</option>
              {SORT_COLUMNS.map((col) => (
                <option key={col.field} value={col.field}>
                  Sort by: {col.label}
                </option>
              ))}
            </Field>
          </div>
          <button
            type="button"
            disabled={sortField === null}
            onClick={() => setSortAsc((prev) => !prev)}
            aria-label={sortAsc ? 'Sort descending' : 'Sort ascending'}
            className="btn-secondary min-h-[44px] min-w-[44px] px-3 rounded-ledger inline-flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {sortAsc ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </Panel>
      </div>

      {displayedItems.length === 0 ? (
        <Panel className="p-8 text-center mb-8">
          <p className="text-sm text-muted-ink mb-4">No applications match your filters.</p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-secondary min-h-[44px] px-4 rounded-ledger text-sm font-medium"
            >
              Clear filters
            </button>
          )}
        </Panel>
      ) : (
      <Panel className="overflow-hidden md:overflow-x-auto mb-8">
        <table className="w-full text-left border-collapse block md:table md:table-fixed min-w-full md:min-w-[800px]">
          <thead className="bg-paper border-b border-hairline hidden md:table-header-group">
            <tr>
              {SORT_COLUMNS.map((col) => {
                const isActive = sortField === col.field;
                const ariaSort = isActive
                  ? sortAsc
                    ? 'ascending'
                    : 'descending'
                  : 'none';
                return (
                  <th
                    key={col.field}
                    aria-sort={ariaSort}
                    className={`${col.widthClass} px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.field, col.defaultAsc)}
                      className="inline-flex items-center gap-1 font-label uppercase text-xs tracking-wider text-muted-ink hover:text-ink focus-ink rounded-ledger transition-colors"
                    >
                      <span>{col.label}</span>
                      <span className="w-4 h-4 inline-flex items-center justify-center shrink-0 text-ink">
                        {isActive &&
                          (sortAsc ? (
                            <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          ))}
                      </span>
                    </button>
                  </th>
                );
              })}
              <th className="w-14 px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline text-right">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group divide-y divide-hairline">
            {displayedItems.map((item) => {
              const rowKey = item.__rowKey;
              const isExpanded = expandedIds.has(rowKey);

              const company = asText(item.company_name);
              const role = asText(item.role);
              const statusKey = String(item.status ?? '').trim().toLowerCase();
              const statusClass = STATUS_CHIP[statusKey] || 'chip-draft';
              const dateApplied = typeof item.date_applied === 'string' ? item.date_applied : null;
              const roleFit = asNumberOrNull(item.role_fit);
              const cultureFit = asNumberOrNull(item.culture_fit);
              const priorityKey = String(item.priority ?? '').trim().toLowerCase();
              const priorityBadgeClass = PRIORITY_BADGE[priorityKey] || '';
              const jobUrl = safeExternalUrl(item.job_link);
              const techStack = Array.isArray(item.tech_stack)
                ? item.tech_stack.map((t) => String(t ?? '')).filter(Boolean)
                : [];
              const salaryText = [asText(item.salary_range, ''), asText(item.currency, '')]
                .filter(Boolean)
                .join(' ');
              const notesText = String(item.notes ?? '');
              const interviewNotesText = String(item.interview_notes ?? '');

              return (
                <React.Fragment key={rowKey}>
                  <tr className="grid grid-cols-[auto_1fr_auto] gap-x-3 gap-y-1 md:table-row p-4 md:p-0 border-b md:border-b-0 border-hairline last:border-0 hover:bg-row-hover transition-colors duration-150 group">
                    <td className="col-span-2 col-start-1 row-start-1 min-w-0 font-display text-lg leading-tight text-ink md:font-sans md:text-sm md:font-medium md:p-4 md:table-cell">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="min-w-0 break-words md:truncate" title={company}>
                          {company}
                        </span>
                        {jobUrl && (
                          <a
                            href={jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="-my-2 md:my-0 text-muted-ink hover:text-ink flex items-center justify-center min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 shrink-0"
                            title="View job posting"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="col-span-3 row-start-2 min-w-0 break-words text-sm text-muted-ink md:p-4 md:table-cell">
                      {role}
                    </td>
                    <td className="col-start-3 row-start-1 justify-self-end md:p-4 md:table-cell">
                      <Chip className={statusClass}>{statusLabel(item.status)}</Chip>
                    </td>
                    <td
                      className="col-start-1 row-start-3 text-muted-ink font-mono tabular-nums uppercase text-sm md:p-4 md:table-cell"
                      title={dateApplied ?? undefined}
                    >
                      <span className="md:hidden font-label text-xs uppercase tracking-wider text-muted-ink mr-2">
                        Applied
                      </span>
                      {formatMonthDay(dateApplied)}
                    </td>
                    <td className="col-start-2 row-start-3 text-muted-ink font-mono tabular-nums text-sm md:p-4 md:table-cell">
                      <span className="md:hidden font-label text-xs uppercase tracking-wider text-muted-ink mr-2">
                        Fit
                      </span>
                      {averageFit(roleFit, cultureFit)}
                    </td>
                    <td className="col-start-3 row-start-3 justify-self-end md:p-4 md:table-cell">
                      {priorityBadgeClass ? (
                        <span
                          className={`bg-transparent font-label text-xs uppercase tracking-wider px-2 py-0.5 rounded-ledger inline-flex ${priorityBadgeClass}`}
                        >
                          {priorityKey.toUpperCase()}
                        </span>
                      ) : (
                        <span className="hidden md:inline text-muted-ink">&mdash;</span>
                      )}
                    </td>
                    <td className="col-span-3 row-start-4 md:w-14 md:p-4 md:table-cell md:text-right">
                      <button
                        type="button"
                        aria-label={isExpanded ? 'Hide details' : 'Show details'}
                        aria-expanded={isExpanded}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(rowKey);
                        }}
                        className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-ledger text-muted-ink hover:text-ink transition-opacity focus-ink ${
                          isExpanded
                            ? 'opacity-100'
                            : 'opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'
                        }`}
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="block md:table-row bg-paper">
                      <td colSpan={7} className="block md:table-cell p-4 sm:p-5 border-t border-hairline">
                        <div className="min-w-0 break-words [overflow-wrap:anywhere]">
                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Location
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.location)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Salary &amp; Currency
                            </dt>
                            <dd className="text-ink mt-0.5">{salaryText || '\u2014'}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Source
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.source)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Recruiter
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.recruiter_name)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Contact
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.contact_info)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Tech Stack
                            </dt>
                            <dd className="text-ink mt-0.5">
                              {techStack.length > 0 ? techStack.join(', ') : '\u2014'}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Job Link
                            </dt>
                            <dd className="text-ink mt-0.5 break-all">
                              {jobUrl ? (
                                <a
                                  href={jobUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="link-ink inline-flex items-center gap-1"
                                >
                                  {jobUrl}
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </a>
                              ) : (
                                '\u2014'
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Dates
                            </dt>
                            <dd className="text-ink mt-0.5">
                              Applied: {asText(item.date_applied)} &middot; Next:{' '}
                              {asText(item.next_action_date)}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Rejection Reason
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.rejection_reason)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Next Action
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.next_action)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Interview Stage
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.interview_stage)}</dd>
                          </div>
                          <div>
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Resume Version
                            </dt>
                            <dd className="text-ink mt-0.5">{asText(item.resume_version)}</dd>
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Notes
                            </dt>
                            <dd className="text-ink mt-0.5 whitespace-pre-wrap">
                              {notesText.trim().length > 0 ? notesText : '\u2014'}
                            </dd>
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <dt className="font-label text-xs uppercase tracking-wider text-muted-ink">
                              Interview Notes
                            </dt>
                            <dd className="text-ink mt-0.5 whitespace-pre-wrap">
                              {interviewNotesText.trim().length > 0 ? interviewNotesText : '\u2014'}
                            </dd>
                          </div>
                        </dl>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </Panel>
      )}
        </div>
      ) : (
        <div
          id="archive-panel-insights"
          role="tabpanel"
          aria-labelledby="archive-tab-insights"
        >
          <Panel className="p-5 mb-8">
            <p className="text-sm text-muted-ink">Insights view</p>
          </Panel>
        </div>
      )}

      <ConfirmDialog
        open={showRestoreConfirm}
        eyebrow="Restore archive"
        message={`Add ${archive.item_count} applications from "${asText(archive.name, 'this archive')}" to your dashboard? Applications you already have with the same company, role and date applied are skipped. The archive is kept.`}
        confirmLabel="Restore archive"
        onConfirm={handleConfirmRestore}
        onCancel={() => setShowRestoreConfirm(false)}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        eyebrow="Delete archive"
        message={`Are you sure you want to permanently delete "${asText(archive.name, 'this archive')}"? This action cannot be undone.`}
        confirmLabel="Delete archive"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
