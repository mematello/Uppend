'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown, ExternalLink, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../../components/ui/PageHeader';
import { Panel } from '../../../../components/ui/Panel';
import { Chip } from '../../../../components/ui/Chip';
import { Alert } from '../../../../components/ui/Alert';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { ApplicationArchive, RestoreResult } from '../../../../lib/types';
import { deleteArchive, fetchArchiveById, restoreArchive } from '../../../../lib/data-source';
import { averageFit, formatMonthDay } from '../../../../lib/utils/ledger-format';
import { safeExternalUrl } from '../../../../lib/utils/safe-url';
import { STATUS_CHIP, statusLabel } from '../../../../lib/utils/status-chip';

const PRIORITY_BADGE: Record<string, string> = {
  high: 'border border-ink text-ink font-semibold',
  medium: 'border border-field-border text-ink',
  low: 'border border-hairline text-muted-ink',
};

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
  const isRestoringRef = useRef(false);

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
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        <Link
          href="/archives"
          className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>
        <p className="text-sm text-muted-ink">Loading archive...</p>
      </div>
    );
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

  const items = Array.isArray(archive.items) ? archive.items : [];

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

      <Panel className="overflow-hidden md:overflow-x-auto mb-8">
        <table className="w-full text-left border-collapse block md:table md:table-fixed min-w-full md:min-w-[800px]">
          <thead className="bg-paper border-b border-hairline hidden md:table-header-group">
            <tr>
              <th className="w-[24%] px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline">
                Company
              </th>
              <th className="w-[24%] px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline">
                Role
              </th>
              <th className="w-[14%] px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline">
                Status
              </th>
              <th className="w-[12%] px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline">
                Applied
              </th>
              <th className="w-[8%] px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline">
                Fit
              </th>
              <th className="w-[10%] px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline">
                Priority
              </th>
              <th className="w-14 px-4 py-3 font-label uppercase text-xs tracking-wider text-muted-ink whitespace-nowrap border-b border-hairline text-right">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group divide-y divide-hairline">
            {items.map((rawItem, idx) => {
              const item = rawItem as unknown as Record<string, unknown>;
              const rowKey = `${String(item.id ?? 'row')}-${idx}`;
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
