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

const RPC_ERROR_MAP: Record<string, { status: number; error: string }> = {
  not_authenticated: { status: 401, error: 'Unauthorized' },
  invalid_name: { status: 400, error: 'Invalid archive name' },
  invalid_items: { status: 400, error: 'Invalid archive items' },
  empty_archive: { status: 400, error: 'No applications found to archive' },
  archive_limit: { status: 409, error: 'Archive limit reached (max 20)' },
  item_limit: { status: 413, error: 'Too many items in archive (max 1000)' },
  archive_too_large: { status: 413, error: 'Archive exceeds 2 MB size limit' },
};

/**
 * Maps known PostgreSQL RPC exception messages to HTTP status codes and safe client messages.
 */
export function mapArchiveRpcError(message?: string | null): { status: number; error: string } {
  if (message) {
    for (const [code, mapped] of Object.entries(RPC_ERROR_MAP)) {
      if (message.includes(code)) {
        return mapped;
      }
    }
  }
  return { status: 500, error: 'Internal server error' };
}
