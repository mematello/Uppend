'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Dialog from './ui/Dialog';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { ApplicationArchiveMeta, DashboardApplication } from '../lib/types';
import { createArchive } from '../lib/data-source';
import {
  archiveSelectionState,
  defaultArchiveName,
  normalizeArchiveName,
  selectionAfterStatusToggle,
  statusCounts,
} from '../lib/utils/archive';
import { statusLabel } from '../lib/utils/status-chip';

const STATUS_OPTIONS = [
  'draft',
  'applied',
  'screening',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'ghosted',
] as const;

export interface ArchiveDialogProps {
  open: boolean;
  apps: DashboardApplication[];
  signedIn?: boolean;
  onClose: () => void;
  onCreated: (meta: ApplicationArchiveMeta, archivedIds: string[]) => void;
}

export function ArchiveDialog({
  open,
  apps,
  signedIn = true,
  onClose,
  onCreated,
}: ArchiveDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [removeAfterArchive, setRemoveAfterArchive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const latestAppsRef = useRef(apps);
  latestAppsRef.current = apps;
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setName(defaultArchiveName(new Date()));
      setSelectedIds(new Set(latestAppsRef.current.map((a) => a.id)));
      setRemoveAfterArchive(true);
      setServerError(null);
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmittingRef.current) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const counts = useMemo(() => statusCounts(apps), [apps]);
  const allSelected = apps.length > 0 && apps.every((app) => selectedIds.has(app.id));

  const selectionState = archiveSelectionState(selectedIds.size, name);

  const validationMessage = useMemo(() => {
    if (selectionState.reason === 'too_many') {
      return 'Archives hold up to 1000 applications. Untick some or narrow the list.';
    }
    if (selectionState.reason === 'none') {
      return 'Select at least one application.';
    }
    if (selectionState.reason === 'name') {
      return 'Enter a name (1 to 60 characters).';
    }
    return null;
  }, [selectionState.reason]);

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(apps.map((app) => app.id)));
  };

  const handleSelectNone = () => {
    setSelectedIds(new Set());
  };

  const handleToggleStatus = (status: string) => {
    setSelectedIds((prev) => selectionAfterStatusToggle(prev, apps, status));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current || !selectionState.ok) return;

    const normalizedName = normalizeArchiveName(name);
    if (!normalizedName) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setServerError(null);

    try {
      const ids = Array.from(selectedIds);
      const meta = await createArchive(signedIn, normalizedName, ids, removeAfterArchive);
      onCreated(meta, ids);
      onClose();
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Failed to create archive');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!open || !mounted) return null;

  const modalContent = (
    <Dialog
      labelId="archive-dialog-label"
      eyebrow="Archive applications"
      onBackdropClick={() => {
        if (!isSubmittingRef.current) onClose();
      }}
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            disabled={isSubmitting}
            className="px-4 rounded-ledger"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="archive-create-form"
            disabled={!selectionState.ok || isSubmitting}
            className="px-4 rounded-ledger disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Creating...' : removeAfterArchive ? 'Archive and remove' : 'Create archive'}
          </Button>
        </>
      }
    >
      <form id="archive-create-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="archive-name-input"
            className="block font-label text-xs uppercase tracking-wider text-muted-ink mb-1.5"
          >
            Archive name
          </label>
          <Field
            id="archive-name-input"
            variant="input"
            type="text"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="text-base"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={allSelected}
            onClick={handleSelectAll}
            className={`${allSelected ? 'btn-primary' : 'btn-secondary'} min-h-[44px] px-3 rounded-ledger text-xs font-label uppercase tracking-wider whitespace-nowrap`}
          >
            All ({apps.length})
          </button>
          <button
            type="button"
            onClick={handleSelectNone}
            className="btn-secondary min-h-[44px] px-3 rounded-ledger text-xs font-label uppercase tracking-wider whitespace-nowrap"
          >
            None
          </button>
          {STATUS_OPTIONS.filter((status) => (counts[status] ?? 0) > 0).map((status) => {
            const count = counts[status] ?? 0;
            const statusApps = apps.filter((app) => app.status === status);
            const active =
              !allSelected &&
              statusApps.length > 0 &&
              statusApps.every((app) => selectedIds.has(app.id));

            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => handleToggleStatus(status)}
                className={`${active ? 'btn-primary' : 'btn-secondary'} min-h-[44px] px-3 rounded-ledger text-xs font-label uppercase tracking-wider whitespace-nowrap`}
              >
                {statusLabel(status)} ({count})
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted-ink">
          Tap a status to archive only those applications. Tap more statuses to add them.
        </p>

        <div className="max-h-64 overflow-y-auto border border-hairline rounded-ledger divide-y divide-hairline bg-paper">
          {apps.length === 0 ? (
            <p className="p-4 text-sm text-muted-ink text-center">No applications available.</p>
          ) : (
            apps.map((app) => (
              <label
                key={app.id}
                className="flex items-center gap-3 px-3 py-2 min-h-[44px] cursor-pointer hover:bg-row-hover transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(app.id)}
                  onChange={() => toggleRow(app.id)}
                  className="w-4 h-4 accent-ink shrink-0"
                />
                <span className="min-w-0 flex-1 text-sm text-ink truncate">
                  <span className="font-medium">{app.company_name}</span>
                  <span className="text-muted-ink"> &mdash; {app.role}</span>
                </span>
                <span className="font-label text-xs uppercase tracking-wider text-muted-ink shrink-0">
                  {statusLabel(app.status)}
                </span>
              </label>
            ))
          )}
        </div>

        <div className="flex items-center justify-between text-xs font-label uppercase tracking-wider text-muted-ink">
          <span>
            {selectedIds.size} of {apps.length} selected
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer text-sm text-ink">
            <input
              type="checkbox"
              checked={removeAfterArchive}
              onChange={(e) => setRemoveAfterArchive(e.target.checked)}
              className="w-4 h-4 accent-ink shrink-0"
            />
            <span>Remove from dashboard after archiving</span>
          </label>
          <p className="text-xs text-muted-ink">
            Your streak, weekly count, goal and heatmap only count applications on your dashboard. Restoring an archive brings them back.
          </p>
          {!signedIn && (
            <p className="text-xs text-muted-ink">
              Local archives are stored in this browser only. Create an account to keep them across devices.
            </p>
          )}
        </div>

        {validationMessage && (
          <p role="status" className="text-sm text-muted-ink">
            {validationMessage}
          </p>
        )}

        {serverError && (
          <p role="status" className="text-sm text-red-700 dark:text-red-400">
            {serverError}
          </p>
        )}
      </form>
    </Dialog>
  );

  return createPortal(modalContent, document.body);
}

export default ArchiveDialog;
