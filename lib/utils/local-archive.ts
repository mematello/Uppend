import { ARCHIVE_FIELDS, ApplicationArchive, ApplicationArchiveMeta, ArchivedApplication } from '../types';
import { normalizeArchiveName } from './archive';

export const LOCAL_ARCHIVE_LIMITS = {
  MAX_ARCHIVES: 50,
  MAX_ITEMS: 1000,
  MAX_BODY_BYTES: 3670016,
  MAX_TOTAL_BYTES: 26214400,
} as const;

const KNOWN_STATUSES = new Set([
  'draft',
  'applied',
  'screening',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'ghosted',
]);

const KNOWN_PRIORITIES = new Set(['low', 'medium', 'high']);

const STRING_FIELD_LIMITS: Record<string, number> = {
  salary_range: 500,
  currency: 500,
  location: 500,
  source: 500,
  recruiter_name: 500,
  contact_info: 500,
  rejection_reason: 500,
  next_action: 500,
  interview_stage: 500,
  resume_version: 500,
  priority: 500,
  status: 500,
  date_applied: 64,
  next_action_date: 64,
  created_at: 64,
  updated_at: 64,
  notes: 20000,
  interview_notes: 20000,
  raw_jd: 50000,
  job_link: 2000,
};

const utf8Encoder = new TextEncoder();

export function utf8ByteLength(s: string): number {
  return utf8Encoder.encode(s).length;
}

export function importBodyBytes(
  name: string,
  createdAtIso: string,
  items: readonly ArchivedApplication[]
): number {
  return utf8ByteLength(JSON.stringify({ name, created_at: createdAtIso, items }));
}

export function sanitizeLocalItem(
  app: Record<string, unknown>
): { ok: true; item: ArchivedApplication } | { ok: false; reason: string } {
  if (!app || typeof app !== 'object' || Array.isArray(app)) {
    return { ok: false, reason: 'application record is invalid' };
  }

  if (typeof app.id !== 'string' || app.id.length > 100) {
    return { ok: false, reason: 'id must be a string up to 100 characters' };
  }

  if (typeof app.company_name !== 'string' || app.company_name.trim().length === 0 || app.company_name.length > 500) {
    return { ok: false, reason: 'company name is missing or over 500 characters' };
  }

  if (typeof app.role !== 'string' || app.role.trim().length === 0 || app.role.length > 500) {
    return { ok: false, reason: 'role is missing or over 500 characters' };
  }

  const out: Record<string, unknown> = {};

  for (const key of ARCHIVE_FIELDS) {
    if (key === 'id' || key === 'company_name' || key === 'role') {
      out[key] = app[key];
      continue;
    }

    if (key === 'tech_stack') {
      const val = app.tech_stack;
      if (Array.isArray(val)) {
        if (val.length > 100) {
          return { ok: false, reason: 'tech stack has more than 100 items' };
        }
        const coerced: string[] = [];
        for (const el of val) {
          const str = String(el);
          if (str.length > 200) {
            return { ok: false, reason: 'tech stack item exceeds 200 characters' };
          }
          coerced.push(str);
        }
        out.tech_stack = coerced;
      }
      continue;
    }

    if (key === 'cover_letter_sent') {
      if (typeof app.cover_letter_sent === 'boolean') {
        out.cover_letter_sent = app.cover_letter_sent;
      }
      continue;
    }

    if (key === 'role_fit' || key === 'culture_fit') {
      const val = app[key];
      out[key] = typeof val === 'number' && Number.isFinite(val) ? val : null;
      continue;
    }

    const limit = STRING_FIELD_LIMITS[key];
    if (limit !== undefined) {
      if (!Object.prototype.hasOwnProperty.call(app, key) || app[key] === undefined) {
        continue;
      }
      const val = app[key];
      if (val === null) {
        out[key] = null;
      } else if (typeof val === 'string') {
        if (val.length > limit) {
          return { ok: false, reason: `${key} exceeds ${limit} characters` };
        }
        out[key] = val;
      } else {
        out[key] = null;
      }
    }
  }

  return { ok: true, item: out as unknown as ArchivedApplication };
}

type PrepareFailureCode =
  | 'name'
  | 'archive_limit'
  | 'empty'
  | 'item_limit'
  | 'invalid_items'
  | 'archive_too_large'
  | 'storage_limit';

function formatAppLabel(app: Record<string, unknown>): string {
  const company = typeof app.company_name === 'string' && app.company_name.trim()
    ? app.company_name.trim()
    : 'Unknown company';
  const role = typeof app.role === 'string' && app.role.trim()
    ? app.role.trim()
    : 'Unknown role';
  return `${company} - ${role}`;
}

export function prepareLocalArchive(params: {
  apps: readonly Record<string, unknown>[];
  ids: readonly string[] | null;
  name: string;
  existingCount: number;
  existingTotalBytes: number;
  now: Date;
  newId: () => string;
}):
  | { ok: true; archive: ApplicationArchive; meta: ApplicationArchiveMeta }
  | { ok: false; code: PrepareFailureCode; error: string } {
  const normalizedName = normalizeArchiveName(params.name);
  if (normalizedName === null) {
    return {
      ok: false,
      code: 'name',
      error: 'Enter an archive name between 1 and 60 characters.',
    };
  }

  if (params.existingCount >= LOCAL_ARCHIVE_LIMITS.MAX_ARCHIVES) {
    return {
      ok: false,
      code: 'archive_limit',
      error: 'Archive limit reached (max 50). Delete an archive before creating a new one.',
    };
  }

  let matched: readonly Record<string, unknown>[];
  if (params.ids === null) {
    matched = params.apps;
  } else {
    const idSet = new Set(params.ids);
    matched = params.apps.filter((app) => typeof app.id === 'string' && idSet.has(app.id));
  }

  if (matched.length === 0) {
    return {
      ok: false,
      code: 'empty',
      error: 'Select at least one application to archive.',
    };
  }

  if (matched.length > LOCAL_ARCHIVE_LIMITS.MAX_ITEMS) {
    return {
      ok: false,
      code: 'item_limit',
      error: 'Archives hold up to 1000 applications. Select fewer applications.',
    };
  }

  const sanitizedItems: ArchivedApplication[] = [];
  let firstFailure: { label: string; reason: string } | null = null;
  let extraFailureCount = 0;

  for (const app of matched) {
    const res = sanitizeLocalItem(app);
    if (res.ok) {
      sanitizedItems.push(res.item);
    } else if (!firstFailure) {
      firstFailure = { label: formatAppLabel(app), reason: res.reason };
    } else {
      extraFailureCount += 1;
    }
  }

  if (firstFailure) {
    const suffix = extraFailureCount > 0 ? ` (and ${extraFailureCount} more)` : '';
    return {
      ok: false,
      code: 'invalid_items',
      error: `Could not archive "${firstFailure.label}": ${firstFailure.reason}${suffix}.`,
    };
  }

  const createdAt = params.now.toISOString();
  if (importBodyBytes(normalizedName, createdAt, sanitizedItems) > LOCAL_ARCHIVE_LIMITS.MAX_BODY_BYTES) {
    return {
      ok: false,
      code: 'archive_too_large',
      error: 'Local archives hold up to about 3.5 MB each. Select fewer applications.',
    };
  }

  const sizeBytes = utf8ByteLength(JSON.stringify(sanitizedItems));
  if (params.existingTotalBytes + sizeBytes > LOCAL_ARCHIVE_LIMITS.MAX_TOTAL_BYTES) {
    return {
      ok: false,
      code: 'storage_limit',
      error: 'Archive storage limit reached (25 MB total). Delete an archive to free space.',
    };
  }

  const id = params.newId();
  const meta: ApplicationArchiveMeta = {
    id,
    name: normalizedName,
    item_count: sanitizedItems.length,
    size_bytes: sizeBytes,
    created_at: createdAt,
  };
  const archive: ApplicationArchive = {
    ...meta,
    items: sanitizedItems,
    schema_version: 1,
  };

  return { ok: true, archive, meta };
}

function normalizeIsoDateOnly(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return null;
  const datePart = trimmed.slice(0, 10);
  const [yStr, mStr, dStr] = datePart.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return datePart;
}

function clampTimestamp(value: unknown, now: Date): string {
  const nowIso = now.toISOString();
  if (typeof value !== 'string' || value.trim().length === 0) {
    return nowIso;
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return nowIso;
  }
  return parsed > now.getTime() ? nowIso : new Date(parsed).toISOString();
}

function restoreDupKey(companyName: string, role: string, dateApplied: string | null): string {
  return `${companyName.trim().toLowerCase()}\0${role.trim().toLowerCase()}\0${dateApplied ?? ''}`;
}

export function planLocalRestore(
  items: readonly unknown[],
  existingApps: readonly Record<string, unknown>[],
  options: { now: Date; newId: () => string }
): { toInsert: Record<string, unknown>[]; skipped: number } {
  const seenKeys = new Set<string>();
  for (const existing of existingApps) {
    if (
      existing &&
      typeof existing === 'object' &&
      typeof existing.company_name === 'string' &&
      typeof existing.role === 'string'
    ) {
      const dateApplied = normalizeIsoDateOnly(existing.date_applied);
      seenKeys.add(restoreDupKey(existing.company_name, existing.role, dateApplied));
    }
  }

  const toInsert: Record<string, unknown>[] = [];
  let skipped = 0;
  const nowIso = options.now.toISOString();

  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      skipped += 1;
      continue;
    }

    const sanitized = sanitizeLocalItem(raw as Record<string, unknown>);
    if (!sanitized.ok) {
      skipped += 1;
      continue;
    }

    const item = sanitized.item;
    const dateApplied = normalizeIsoDateOnly(item.date_applied);
    const key = restoreDupKey(item.company_name, item.role, dateApplied);
    if (seenKeys.has(key)) {
      skipped += 1;
      continue;
    }
    seenKeys.add(key);

    const rawStatus = typeof item.status === 'string' ? item.status.trim().toLowerCase() : '';
    const status = KNOWN_STATUSES.has(rawStatus) ? rawStatus : 'draft';

    const rawPriority = typeof item.priority === 'string' ? item.priority.trim().toLowerCase() : '';
    const priority = KNOWN_PRIORITIES.has(rawPriority) ? rawPriority : null;

    const currency =
      typeof item.currency === 'string' && item.currency.trim().length > 0
        ? item.currency.trim()
        : 'PHP';

    const roleFit =
      typeof item.role_fit === 'number' && item.role_fit >= 1 && item.role_fit <= 5
        ? Math.round(item.role_fit)
        : null;
    const cultureFit =
      typeof item.culture_fit === 'number' && item.culture_fit >= 1 && item.culture_fit <= 5
        ? Math.round(item.culture_fit)
        : null;

    toInsert.push({
      ...item,
      id: options.newId(),
      company_name: item.company_name.trim(),
      role: item.role.trim(),
      tech_stack: Array.isArray(item.tech_stack) ? item.tech_stack : [],
      currency,
      date_applied: dateApplied,
      next_action_date: normalizeIsoDateOnly(item.next_action_date),
      status,
      priority,
      role_fit: roleFit,
      culture_fit: cultureFit,
      cover_letter_sent: typeof item.cover_letter_sent === 'boolean' ? item.cover_letter_sent : false,
      reminder_enabled: false,
      next_action_reminder_sent: false,
      created_at: clampTimestamp(item.created_at, options.now),
      updated_at: nowIso,
    });
  }

  return { toInsert, skipped };
}

export function classifyImportResponse(
  status: number | null,
  message?: string
): 'imported' | 'skip' | 'stop' {
  if (status === 201) return 'imported';
  if (status === 400) return 'skip';
  if (status === 413) {
    if (message && message.toLowerCase().includes('storage limit')) {
      return 'stop';
    }
    return 'skip';
  }
  return 'stop';
}

export function prepareArchiveImport(
  archive: unknown,
  nowIso: string
):
  | { ok: true; payload: { name: string; created_at?: string; items: ArchivedApplication[] } }
  | { ok: false; reason: string } {
  if (!archive || typeof archive !== 'object' || Array.isArray(archive)) {
    return { ok: false, reason: 'Archive record is invalid' };
  }

  const raw = archive as Record<string, unknown>;
  if (!Array.isArray(raw.items) || raw.items.length === 0) {
    return { ok: false, reason: 'Archive has no items' };
  }

  if (raw.items.length > LOCAL_ARCHIVE_LIMITS.MAX_ITEMS) {
    return { ok: false, reason: 'Archive exceeds 1000 items' };
  }

  const items: ArchivedApplication[] = [];
  for (const elem of raw.items) {
    if (!elem || typeof elem !== 'object' || Array.isArray(elem)) {
      return { ok: false, reason: 'Archive contains an invalid item' };
    }
    const sanitized = sanitizeLocalItem(elem as Record<string, unknown>);
    if (!sanitized.ok) {
      return { ok: false, reason: sanitized.reason };
    }
    items.push(sanitized.item);
  }

  const name =
    typeof raw.name === 'string'
      ? (normalizeArchiveName(raw.name) ?? 'Local archive')
      : 'Local archive';

  let createdAt: string | undefined;
  if (typeof raw.created_at === 'string' && raw.created_at.trim().length > 0) {
    const parsedArchiveMs = Date.parse(raw.created_at);
    const nowMs = Date.parse(nowIso);
    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
    if (
      isoRegex.test(raw.created_at) &&
      !Number.isNaN(parsedArchiveMs) &&
      !Number.isNaN(nowMs) &&
      parsedArchiveMs <= nowMs
    ) {
      createdAt = raw.created_at;
    }
  }

  if (importBodyBytes(name, createdAt ?? nowIso, items) > LOCAL_ARCHIVE_LIMITS.MAX_BODY_BYTES) {
    return { ok: false, reason: 'Archive exceeds import payload size limit' };
  }

  const payload: { name: string; created_at?: string; items: ArchivedApplication[] } = {
    name,
    ...(createdAt !== undefined ? { created_at: createdAt } : {}),
    items,
  };

  return { ok: true, payload };
}

export function planMigrationCleanup(params: {
  appsOk: boolean | null;
  archiveOutcomes: readonly { id: string; outcome: 'imported' | 'skip' | 'stop' | 'not_attempted' }[];
}): {
  clearApplications: boolean;
  deleteArchiveIds: string[];
  keptArchiveIds: string[];
  clearEverything: boolean;
} {
  const clearApplications = params.appsOk === true;
  const deleteArchiveIds: string[] = [];
  const keptArchiveIds: string[] = [];

  for (const entry of params.archiveOutcomes) {
    if (entry.outcome === 'imported') {
      deleteArchiveIds.push(entry.id);
    } else {
      keptArchiveIds.push(entry.id);
    }
  }

  const allArchivesImported = params.archiveOutcomes.every((entry) => entry.outcome === 'imported');
  const clearEverything = params.appsOk !== false && allArchivesImported;

  return {
    clearApplications,
    deleteArchiveIds,
    keptArchiveIds,
    clearEverything,
  };
}
