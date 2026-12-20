import { z } from 'zod';
import { ARCHIVE_FIELDS, ArchivedApplication } from '../types';

export const ARCHIVE_LIMITS = {
  MAX_ARCHIVES: 20,
  MAX_ITEMS: 1000,
  MAX_BYTES: 2097152,
  NAME_MAX: 60,
} as const;

/**
 * Normalizes a user-supplied archive name by stripping control characters,
 * collapsing internal whitespace runs to a single space, and trimming.
 * Returns null if the result is empty or exceeds NAME_MAX characters.
 */
export function normalizeArchiveName(input: string): string | null {
  const normalized = input
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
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

export const archiveCreateSchema = z.object({
  name: z.string(),
  ids: z.array(z.string().uuid()).max(ARCHIVE_LIMITS.MAX_ITEMS).optional(),
});

export const archiveImportSchema = z.object({
  name: z.string(),
  created_at: z.string().datetime({ offset: true }).optional(),
  items: z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(ARCHIVE_LIMITS.MAX_ITEMS),
});
