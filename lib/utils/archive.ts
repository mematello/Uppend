import { z } from 'zod';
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

export const archiveCreateSchema = z.object({
  name: z.string().max(200),
  ids: z.array(z.string().uuid()).max(ARCHIVE_LIMITS.MAX_ITEMS).optional(),
});

const nullableOptString500 = z.string().max(500).nullable().optional();
const nullableOptString64 = z.string().max(64).nullable().optional();
const nullableOptString20000 = z.string().max(20000).nullable().optional();

const archiveImportItemSchema = z.object({
  id: z.string().max(100),
  company_name: z
    .string()
    .max(500)
    .refine((s) => s.trim().length > 0),
  role: z
    .string()
    .max(500)
    .refine((s) => s.trim().length > 0),
  tech_stack: z.array(z.string().max(200)).max(100).optional(),
  salary_range: nullableOptString500,
  currency: nullableOptString500,
  location: nullableOptString500,
  source: nullableOptString500,
  recruiter_name: nullableOptString500,
  contact_info: nullableOptString500,
  rejection_reason: nullableOptString500,
  next_action: nullableOptString500,
  interview_stage: nullableOptString500,
  resume_version: nullableOptString500,
  priority: nullableOptString500,
  status: nullableOptString500,
  notes: nullableOptString20000,
  interview_notes: nullableOptString20000,
  date_applied: nullableOptString64,
  next_action_date: nullableOptString64,
  created_at: nullableOptString64,
  updated_at: nullableOptString64,
  job_link: z.string().max(2000).nullable().optional(),
  cover_letter_sent: z.boolean().optional(),
  role_fit: z.number().nullable().optional(),
  culture_fit: z.number().nullable().optional(),
});

export const archiveImportSchema = z.object({
  name: z.string().max(200),
  created_at: z.string().datetime({ offset: true }).optional(),
  items: z
    .array(archiveImportItemSchema)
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

/**
 * Returns a default archive name formatted as 'Archive YYYY-MM-DD' using local date parts.
 */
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
