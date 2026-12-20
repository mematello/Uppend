'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { User } from '@supabase/supabase-js';
import Dialog from './ui/Dialog';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { ApplicationArchiveMeta, DashboardApplication } from '../lib/types';
import { createArchive } from '../lib/data-source';
import {
  archiveSelectionState,
  defaultArchiveName,
  normalizeArchiveName,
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
  onClose: () => void;
  onCreated: (meta: ApplicationArchiveMeta) => void;
}

export function ArchiveDialog({ open, apps, onClose, onCreated }: ArchiveDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setName(defaultArchiveName(new Date()));
    setStatusFilter('All');
    setSelectedIds(new Set(apps.map((a) => a.id)));
    setServerError(null);
    setIsSubmitting(false);
    isSubmittingRef.current = false;
  }, [open, apps]);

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

  const visibleApps = useMemo(() => {
    if (statusFilter === 'All') return apps;
    return apps.filter((app) => app.status === statusFilter);
  }, [apps, statusFilter]);

  const allVisibleSelected =
    visibleApps.length > 0 && visibleApps.every((app) => selectedIds.has(app.id));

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

  const toggleVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const app of visibleApps) {
          next.delete(app.id);
        }
      } else {
        for (const app of visibleApps) {
          next.add(app.id);
        }
      }
      return next;
    });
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
      const ids = selectedIds.size === apps.length ? null : Array.from(selectedIds);
      const meta = await createArchive({ id: 'auth' } as User, normalizedName, ids);
      onCreated(meta);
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
            {isSubmitting ? 'Creating...' : 'Create archive'}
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

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
          <div className="w-full sm:w-44">
            <Field
              variant="select"
              aria-label="Filter applications by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-base"
            >
              <option value="All">All statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </Field>
          </div>
          <button
            type="button"
            onClick={toggleVisible}
            disabled={visibleApps.length === 0}
            className="btn-secondary min-h-[44px] px-3 rounded-ledger text-sm font-medium whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {allVisibleSelected ? 'Clear visible' : 'Select all visible'}
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto border border-hairline rounded-ledger divide-y divide-hairline bg-paper">
          {visibleApps.length === 0 ? (
            <p className="p-4 text-sm text-muted-ink text-center">
              No applications match this status.
            </p>
          ) : (
            visibleApps.map((app) => (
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
                  <span className="text-muted-ink"> — {app.role}</span>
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
