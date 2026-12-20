import { ARCHIVE_FIELDS, ArchivedApplication } from '../types';

export const ARCHIVE_LIMITS = {
  MAX_ARCHIVES: 20,
  MAX_ITEMS: 1000,
  MAX_BYTES: 2097152,
  NAME_MAX: 60,
} as const;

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
