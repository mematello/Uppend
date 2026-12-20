import { z } from 'zod';
import { ARCHIVE_LIMITS } from './archive';

export const archiveCreateSchema = z.object({
  name: z.string().max(200),
  ids: z.array(z.string().uuid()).max(ARCHIVE_LIMITS.MAX_ITEMS).optional(),
  remove: z.boolean().optional(),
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
  raw_jd: z.string().max(50000).nullable().optional(),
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
  archive_not_found: { status: 404, error: 'Archive not found' },
  archive_limit: { status: 409, error: 'Archive limit reached (max 50)' },
  item_limit: { status: 413, error: 'Too many items in archive (max 1000)' },
  archive_too_large: { status: 413, error: 'Archive exceeds 8 MB size limit' },
  storage_limit: { status: 413, error: 'Archive storage limit reached (25 MB total)' },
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
