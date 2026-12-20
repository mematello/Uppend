import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARCHIVE_FIELDS } from '../lib/types';
import {
  ARCHIVE_LIMITS,
  normalizeArchiveName,
  buildArchiveSnapshot,
  defaultArchiveName,
  archiveSelectionState,
  statusCounts,
  selectionAfterStatusToggle,
  formatMegabytes,
} from '../lib/utils/archive';
import { archiveCreateSchema, archiveImportSchema } from '../lib/utils/archive-schemas';

const EXPECTED_ARCHIVE_FIELDS = [
  'id',
  'company_name',
  'role',
  'tech_stack',
  'salary_range',
  'currency',
  'location',
  'source',
  'recruiter_name',
  'contact_info',
  'notes',
  'date_applied',
  'status',
  'job_link',
  'priority',
  'resume_version',
  'cover_letter_sent',
  'role_fit',
  'culture_fit',
  'rejection_reason',
  'next_action',
  'next_action_date',
  'interview_stage',
  'interview_notes',
  'raw_jd',
  'created_at',
  'updated_at',
] as const;

const EXCLUDED_FIELDS = [
  'user_id',
  'extraction_confidence',
  'reminder_enabled',
  'next_action_reminder_sent',
] as const;

describe('ARCHIVE_FIELDS allowlist', () => {
  it('matches the exact pinned field list', () => {
    expect([...ARCHIVE_FIELDS]).toEqual([...EXPECTED_ARCHIVE_FIELDS]);
  });

  it('excludes sensitive and internal fields', () => {
    const fieldSet = new Set<string>(ARCHIVE_FIELDS);
    for (const excluded of EXCLUDED_FIELDS) {
      expect(fieldSet.has(excluded)).toBe(false);
    }
  });
});

describe('buildArchiveSnapshot', () => {
  it('keeps only ARCHIVE_FIELDS and strips user_id, raw_jd, extraction_confidence, and unknown keys', () => {
    const input = [
      {
        id: 'app-1',
        user_id: 'user-secret',
        company_name: 'Acme',
        role: 'Engineer',
        tech_stack: ['TypeScript'],
        salary_range: '100k',
        currency: 'USD',
        location: 'Remote',
        source: 'LinkedIn',
        recruiter_name: 'Jane',
        contact_info: 'jane@acme.com',
        notes: 'Good fit',
        date_applied: '2026-01-10',
        status: 'applied',
        job_link: 'https://acme.com/jobs/1',
        priority: 'high',
        resume_version: 'v1',
        cover_letter_sent: true,
        role_fit: 5,
        culture_fit: 4,
        rejection_reason: null,
        next_action: 'Follow up',
        next_action_date: '2026-01-17',
        interview_stage: null,
        interview_notes: null,
        created_at: '2026-01-10T00:00:00Z',
        updated_at: '2026-01-10T00:00:00Z',
        raw_jd: 'Very long raw job description',
        extraction_confidence: { company_name: 'high' },
        reminder_enabled: true,
        next_action_reminder_sent: false,
        unknown_extra_key: 'should-be-dropped',
      },
    ];

    const result = buildArchiveSnapshot(input);
    expect(result).toHaveLength(1);
    expect(Object.keys(result[0]).sort()).toEqual([...EXPECTED_ARCHIVE_FIELDS].sort());
    expect(result[0]).toHaveProperty('raw_jd', 'Very long raw job description');
    expect(result[0]).not.toHaveProperty('user_id');
    expect(result[0]).not.toHaveProperty('extraction_confidence');
    expect(result[0]).not.toHaveProperty('reminder_enabled');
    expect(result[0]).not.toHaveProperty('next_action_reminder_sent');
    expect(result[0]).not.toHaveProperty('unknown_extra_key');
  });
});

describe('normalizeArchiveName', () => {
  it('returns null for empty or whitespace-only strings', () => {
    expect(normalizeArchiveName('')).toBeNull();
    expect(normalizeArchiveName('   \t\n  ')).toBeNull();
  });

  it('replaces control characters and whitespace runs with a single space', () => {
    expect(normalizeArchiveName('  Q4\x00  2026\x1F  Batch\x7F  ')).toBe('Q4 2026 Batch');
    expect(normalizeArchiveName('Q4\x00Batch')).toBe('Q4 Batch');
  });

  it('collapses tab or newline between words to a single space', () => {
    expect(normalizeArchiveName('Q4\t\nBatch')).toBe('Q4 Batch');
  });

  it('removes zero-width space and right-to-left override characters', () => {
    expect(normalizeArchiveName('a \u200B b')).toBe('a b');
    expect(normalizeArchiveName('Q4\u200BBatch')).toBe('Q4Batch');
    expect(normalizeArchiveName('Q4\u202EBatch')).toBe('Q4Batch');
  });

  it('accepts 60 characters and rejects 61 characters', () => {
    const exact60 = 'a'.repeat(ARCHIVE_LIMITS.NAME_MAX);
    const over61 = 'a'.repeat(ARCHIVE_LIMITS.NAME_MAX + 1);
    expect(normalizeArchiveName(exact60)).toBe(exact60);
    expect(normalizeArchiveName(over61)).toBeNull();
  });

  it('handles unicode characters properly', () => {
    const unicodeName = '  2026 — Café Applications 🚀  ';
    expect(normalizeArchiveName(unicodeName)).toBe('2026 — Café Applications 🚀');
    const sixtyEmojis = '🚀'.repeat(60);
    const sixtyOneEmojis = '🚀'.repeat(61);
    expect(normalizeArchiveName(sixtyEmojis)).toBe(sixtyEmojis);
    expect(normalizeArchiveName(sixtyOneEmojis)).toBeNull();
  });
});

describe('archiveCreateSchema', () => {
  const validUuid = '123e4567-e89b-12d3-a456-426614174000';

  it('accepts valid name without ids or with valid uuid array and remove flag', () => {
    expect(archiveCreateSchema.safeParse({ name: 'Q4 Batch' }).success).toBe(true);
    expect(archiveCreateSchema.safeParse({ name: 'Q4 Batch', ids: [validUuid], remove: true }).success).toBe(true);
    expect(archiveCreateSchema.safeParse({ name: 'Q4 Batch', remove: 'yes' }).success).toBe(false);
  });

  it('rejects non-string name, name > 200 chars, invalid uuid, or > 1000 ids', () => {
    expect(archiveCreateSchema.safeParse({ name: 123 }).success).toBe(false);
    expect(archiveCreateSchema.safeParse({ name: 'a'.repeat(200) }).success).toBe(true);
    expect(archiveCreateSchema.safeParse({ name: 'a'.repeat(201) }).success).toBe(false);
    expect(archiveCreateSchema.safeParse({ name: 'Q4', ids: ['not-a-uuid'] }).success).toBe(false);
    const tooManyIds = Array.from({ length: 1001 }, () => validUuid);
    expect(archiveCreateSchema.safeParse({ name: 'Q4', ids: tooManyIds }).success).toBe(false);
  });
});

describe('archiveImportSchema', () => {
  const validItem = {
    id: 'local_1',
    company_name: 'Acme',
    role: 'Engineer',
  };

  it('accepts valid import payload with or without created_at', () => {
    expect(
      archiveImportSchema.safeParse({
        name: 'Local Archive',
        items: [validItem],
      }).success
    ).toBe(true);

    expect(
      archiveImportSchema.safeParse({
        name: 'Local Archive',
        created_at: '2026-12-01T10:00:00.000Z',
        items: [{ ...validItem, raw_jd: 'Job text' }],
      }).success
    ).toBe(true);
    expect(
      archiveImportSchema.safeParse({
        name: 'Local Archive',
        items: [{ ...validItem, raw_jd: 'a'.repeat(50001) }],
      }).success
    ).toBe(false);
  });

  it('strips unknown keys from parsed items', () => {
    const parsed = archiveImportSchema.safeParse({
      name: 'Local Archive',
      items: [
        {
          ...validItem,
          user_id: 'secret-user',
          extraction_confidence: { company_name: 'high' },
          extra_unknown: 123,
        },
      ],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.items[0]).toEqual(validItem);
      expect(parsed.data.items[0]).not.toHaveProperty('user_id');
      expect(parsed.data.items[0]).not.toHaveProperty('extraction_confidence');
      expect(parsed.data.items[0]).not.toHaveProperty('extra_unknown');
    }
  });

  it('accepts 200-char name and rejects 201-char name', () => {
    expect(
      archiveImportSchema.safeParse({
        name: 'a'.repeat(200),
        items: [validItem],
      }).success
    ).toBe(true);
    expect(
      archiveImportSchema.safeParse({
        name: 'a'.repeat(201),
        items: [validItem],
      }).success
    ).toBe(false);
  });

  it('rejects wrong field types, missing company_name, and oversize strings', () => {
    expect(
      archiveImportSchema.safeParse({
        name: 'A',
        items: [{ ...validItem, role_fit: 'five' }],
      }).success
    ).toBe(false);

    expect(
      archiveImportSchema.safeParse({
        name: 'A',
        items: [{ id: 'local_1', role: 'Engineer' }],
      }).success
    ).toBe(false);

    expect(
      archiveImportSchema.safeParse({
        name: 'A',
        items: [{ ...validItem, company_name: 'a'.repeat(501) }],
      }).success
    ).toBe(false);
  });

  it('rejects empty items, > 1000 items, non-object items, and invalid created_at', () => {
    expect(archiveImportSchema.safeParse({ name: 'A', items: [] }).success).toBe(false);
    const tooManyItems = Array.from({ length: 1001 }, (_, i) => ({
      ...validItem,
      id: `id-${i}`,
    }));
    expect(archiveImportSchema.safeParse({ name: 'A', items: tooManyItems }).success).toBe(false);
    expect(archiveImportSchema.safeParse({ name: 'A', items: ['not-object'] }).success).toBe(false);
    expect(
      archiveImportSchema.safeParse({
        name: 'A',
        created_at: 'not-a-date',
        items: [validItem],
      }).success
    ).toBe(false);
  });
});

describe('defaultArchiveName', () => {
  it('formats local date parts as Archive YYYY-MM-DD', () => {
    const d = new Date(2026, 11, 5, 14, 30, 0);
    expect(defaultArchiveName(d)).toBe('Archive 2026-12-05');
  });
});

describe('archiveSelectionState', () => {
  it('returns ok when count is 1..1000 and name is valid', () => {
    expect(archiveSelectionState(1, 'Q4 Batch')).toEqual({ ok: true, reason: null });
    expect(archiveSelectionState(1000, 'Q4 Batch')).toEqual({ ok: true, reason: null });
  });

  it('returns too_many, none, or name for invalid inputs', () => {
    expect(archiveSelectionState(1001, 'Q4 Batch')).toEqual({ ok: false, reason: 'too_many' });
    expect(archiveSelectionState(0, 'Q4 Batch')).toEqual({ ok: false, reason: 'none' });
    expect(archiveSelectionState(5, '   ')).toEqual({ ok: false, reason: 'name' });
    expect(archiveSelectionState(5, 'a'.repeat(61))).toEqual({ ok: false, reason: 'name' });
  });
});

describe('lib/utils/archive.ts client bundle hygiene', () => {
  it('does not import or reference zod', () => {
    const src = readFileSync(join(process.cwd(), 'lib/utils/archive.ts'), 'utf8');
    expect(src).not.toContain('zod');
  });
});

describe('statusCounts', () => {
  it('counts applications per status', () => {
    expect(
      statusCounts([
        { status: 'applied' },
        { status: 'applied' },
        { status: 'rejected' },
      ])
    ).toEqual({ applied: 2, rejected: 1 });
    expect(statusCounts([])).toEqual({});
  });
});

describe('selectionAfterStatusToggle', () => {
  const apps = [
    { id: '1', status: 'applied' },
    { id: '2', status: 'applied' },
    { id: '3', status: 'rejected' },
    { id: '4', status: 'offer' },
  ];

  it('narrows to only status X when all are selected, adds Y, then toggles X off to leave only Y', () => {
    const all = new Set(['1', '2', '3', '4']);
    const onlyApplied = selectionAfterStatusToggle(all, apps, 'applied');
    expect([...onlyApplied].sort()).toEqual(['1', '2']);

    const plusRejected = selectionAfterStatusToggle(onlyApplied, apps, 'rejected');
    expect([...plusRejected].sort()).toEqual(['1', '2', '3']);

    const onlyRejected = selectionAfterStatusToggle(plusRejected, apps, 'applied');
    expect([...onlyRejected]).toEqual(['3']);
  });

  it('adds matching status from none and handles a single-status list where X is all', () => {
    const fromNone = selectionAfterStatusToggle(new Set(), apps, 'rejected');
    expect([...fromNone]).toEqual(['3']);

    const singleStatusApps = [
      { id: '1', status: 'applied' },
      { id: '2', status: 'applied' },
    ];
    const singleResult = selectionAfterStatusToggle(
      new Set(['1', '2']),
      singleStatusApps,
      'applied'
    );
    expect([...singleResult].sort()).toEqual(['1', '2']);
  });

  it('does not mutate the input set', () => {
    const input = new Set(['1', '2', '3', '4']);
    const snapshot = [...input];
    selectionAfterStatusToggle(input, apps, 'applied');
    expect([...input]).toEqual(snapshot);

    const partial = new Set(['1']);
    selectionAfterStatusToggle(partial, apps, 'applied');
    expect([...partial]).toEqual(['1']);
  });
});

describe('formatMegabytes', () => {
  it('formats bytes to one decimal place in MiB', () => {
    expect(formatMegabytes(0)).toBe('0.0');
    expect(formatMegabytes(1048576)).toBe('1.0');
    expect(formatMegabytes(26214400)).toBe('25.0');
    expect(formatMegabytes(-100)).toBe('0.0');
  });
});
