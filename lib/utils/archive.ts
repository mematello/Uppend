import { ARCHIVE_FIELDS, ArchivedApplication } from '../types';

export const ARCHIVE_LIMITS = {
  MAX_ARCHIVES: 50,
  MAX_ITEMS: 1000,
  MAX_BYTES: 8388608,
  MAX_TOTAL_BYTES: 26214400,
  NAME_MAX: 60,
} as const;

/**
 * Formats a byte count in megabytes with one decimal place.
 */
export function formatMegabytes(bytes: number): string {
  const safeBytes = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  return (safeBytes / (1024 * 1024)).toFixed(1);
}

/**
 * Normalizes a user-supplied archive name by stripping zero-width/bidi characters,
 * replacing whitespace and control character runs with a single space, and trimming.
 * Returns null if the result is empty or exceeds NAME_MAX characters.
 */
export function normalizeArchiveName(input: string): string | null {
  const normalized = input
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g, '')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();

  if (normalized.length === 0) return null;
  if ([...normalized].length > ARCHIVE_LIMITS.NAME_MAX) return null;
  return normalized;
}

/**
 * Builds an array of application snapshots containing only ARCHIVE_FIELDS keys,
 * dropping excluded and unknown properties.
 */
export function buildArchiveSnapshot(
  apps: readonly Record<string, unknown>[]
): ArchivedApplication[] {
  return apps.map((app) => {
    const snapshot: Record<string, unknown> = {};
    for (const key of ARCHIVE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(app, key)) {
        snapshot[key] = app[key];
      }
    }
    return snapshot as unknown as ArchivedApplication;
  });
}

export function defaultArchiveName(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `Archive ${year}-${month}-${day}`;
}

export type ArchiveSelectionReason = 'name' | 'none' | 'too_many' | null;

/**
 * Evaluates whether the current archive selection count and name are valid for submission.
 */
export function archiveSelectionState(
  selectedCount: number,
  name: string
): { ok: boolean; reason: ArchiveSelectionReason } {
  if (selectedCount > ARCHIVE_LIMITS.MAX_ITEMS) {
    return { ok: false, reason: 'too_many' };
  }
  if (selectedCount <= 0) {
    return { ok: false, reason: 'none' };
  }
  if (normalizeArchiveName(name) === null) {
    return { ok: false, reason: 'name' };
  }
  return { ok: true, reason: null };
}

/**
 * Counts applications grouped by status.
 */
export function statusCounts(apps: readonly { status: string }[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const app of apps) {
    counts[app.status] = (counts[app.status] || 0) + 1;
  }
  return counts;
}

/**
 * If all applications are selected, narrows selection to only `status`.
 * Otherwise toggles all applications of `status` off if all are selected, or on if not.
 * Never mutates the input set.
 */
export function selectionAfterStatusToggle(
  selected: ReadonlySet<string>,
  apps: readonly { id: string; status: string }[],
  status: string
): Set<string> {
  const matchingIds = apps.filter((app) => app.status === status).map((app) => app.id);
  if (matchingIds.length === 0) return new Set(selected);

  const allAppsSelected = apps.length > 0 && apps.every((app) => selected.has(app.id));
  if (allAppsSelected) {
    return new Set(matchingIds);
  }

  const next = new Set(selected);
  const allStatusSelected = matchingIds.every((id) => next.has(id));
  for (const id of matchingIds) {
    if (allStatusSelected) {
      next.delete(id);
    } else {
      next.add(id);
    }
  }
  return next;
}
