'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Panel } from '../../../components/ui/Panel';
import { Alert } from '../../../components/ui/Alert';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ApplicationArchiveMeta, RestoreResult } from '../../../lib/types';
import { deleteArchive, fetchArchives, restoreArchive } from '../../../lib/data-source';
import { ARCHIVE_LIMITS, formatMegabytes } from '../../../lib/utils/archive';

export default function ArchivesClient({
  isLocal,
  initialArchives = [],
  initialError = null,
}: {
  isLocal: boolean;
  initialArchives?: ApplicationArchiveMeta[];
  initialError?: string | null;
}) {
  const [archives, setArchives] = useState<ApplicationArchiveMeta[]>(initialArchives);
  const [isLoading, setIsLoading] = useState(isLocal);
  const [error, setError] = useState<string | null>(initialError);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ApplicationArchiveMeta | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ApplicationArchiveMeta | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const isRestoringRef = useRef(false);

  useEffect(() => {
    if (!isLocal) return;

    let active = true;
    setIsLoading(true);
    setError(null);

    fetchArchives(false)
      .then((data) => {
        if (active) setArchives(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load archives');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isLocal]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    setDeletingId(target.id);
    setError(null);

    try {
      await deleteArchive(!isLocal, target.id);
      setArchives((prev) => prev.filter((item) => item.id !== target.id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete archive');
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || isRestoringRef.current) return;
    const target = pendingRestore;
    setPendingRestore(null);
    isRestoringRef.current = true;
    setRestoringId(target.id);
    setError(null);
    setRestoreResult(null);

    try {
      const result = await restoreArchive(!isLocal, target.id);
      setRestoreResult(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to restore archive');
    } finally {
      isRestoringRef.current = false;
      setRestoringId(null);
    }
  };

  const totalBytes = archives.reduce((sum, item) => sum + (item.size_bytes ?? 0), 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
      <Link
        href="/dashboard"
        className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4"
        aria-label="Back"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      </Link>

      <PageHeader eyebrow="05 / ARCHIVES" title="Past applications" />

      <div className="space-y-4">
        {isLocal && (
          <Alert tone="default">
            Local archives are stored in this browser only.{' '}
            <Link href="/signup" className="link-ink font-medium">
              Sign up
            </Link>{' '}
            or{' '}
            <Link href="/login" className="link-ink font-medium">
              Log in
            </Link>
          </Alert>
        )}

        {!isLoading && (
          <div className="font-label text-xs uppercase tracking-wider text-muted-ink">
            {archives.length} of {ARCHIVE_LIMITS.MAX_ARCHIVES} archives, {formatMegabytes(totalBytes)} MB of 25 MB used
          </div>
        )}

        {restoreResult && (
          <p role="status" className="text-sm text-ink">
            Restored {restoreResult.inserted}, skipped {restoreResult.skipped}.{' '}
            <Link href="/dashboard" className="link-ink font-medium">
              Go to dashboard
            </Link>
          </p>
        )}

        {error && (
          <p role="status" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}

        <Panel className="overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-ink">
              Loading archives...
            </div>
          ) : archives.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-ink">
              No archives yet. Create one from the dashboard.{' '}
              <Link href="/dashboard" className="link-ink font-medium">
                Go to dashboard
              </Link>
            </div>
          ) : (
              <ul className="divide-y divide-hairline">
                {archives.map((archive) => {
                  const formattedDate = new Date(archive.created_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  });

                  return (
                    <li
                      key={archive.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-row-hover transition-colors"
                    >
                      <Link
                        href={`/archives/${archive.id}`}
                        className="min-w-0 flex-1 focus-ink rounded-ledger"
                      >
                        <div className="font-display text-lg text-ink truncate">
                          {archive.name}
                        </div>
                        <div className="text-xs font-label uppercase tracking-wider text-muted-ink mt-0.5">
                          {archive.item_count} applications &middot; {formattedDate}
                        </div>
                      </Link>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={restoringId === archive.id || deletingId === archive.id}
                          onClick={() => setPendingRestore(archive)}
                          className="btn-secondary min-h-[44px] px-4 rounded-ledger text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <RotateCcw className="w-4 h-4" aria-hidden="true" />
                          {restoringId === archive.id ? 'Restoring...' : 'Restore'}
                        </button>

                        <button
                          type="button"
                          disabled={deletingId === archive.id || restoringId === archive.id}
                          onClick={() => setPendingDelete(archive)}
                          className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-ledger border border-red-700 dark:border-red-500 bg-transparent text-sm font-medium text-red-700 dark:text-red-400 hover:bg-row-hover focus-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          {deletingId === archive.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <ConfirmDialog
            open={pendingRestore !== null}
            eyebrow="Restore archive"
            message={
              pendingRestore
                ? `Add ${pendingRestore.item_count} applications from "${pendingRestore.name}" to your dashboard? Applications you already have with the same company, role and date applied are skipped. The archive is kept.`
                : ''
            }
            confirmLabel="Restore archive"
            onConfirm={handleConfirmRestore}
            onCancel={() => setPendingRestore(null)}
          />

          <ConfirmDialog
            open={pendingDelete !== null}
            eyebrow="Delete archive"
            message={
              pendingDelete
                ? `Are you sure you want to permanently delete "${pendingDelete.name}"? This action cannot be undone.`
                : ''
            }
            confirmLabel="Delete archive"
            destructive
            onConfirm={handleConfirmDelete}
            onCancel={() => setPendingDelete(null)}
          />
      </div>
    </div>
  );
}
