import { describe, it, expect } from 'vitest';
import {
  LOCAL_ARCHIVE_LIMITS,
  utf8ByteLength,
  importBodyBytes,
  sanitizeLocalItem,
  prepareLocalArchive,
  planLocalRestore,
  classifyImportResponse,
  prepareArchiveImport,
  planMigrationCleanup,
} from '../lib/utils/local-archive';
import { archiveImportSchema } from '../lib/utils/archive-schemas';

function makeApp(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'local_abc123_1700000000000',
    company_name: 'Acme Corp',
    role: 'Frontend Engineer',
    tech_stack: ['TypeScript', 'React'],
    salary_range: '100k-120k',
    currency: 'PHP',
    location: 'Remote',
    source: 'LinkedIn',
    recruiter_name: 'Jane Doe',
    contact_info: 'jane@acme.test',
    notes: 'Great team',
    date_applied: '2026-12-01',
    status: 'applied',
    job_link: 'https://acme.test/jobs/1',
    priority: 'high',
    resume_version: 'v2',
    cover_letter_sent: true,
    role_fit: 4,
    culture_fit: 5,
    rejection_reason: null,
    next_action: 'Follow up',
    next_action_date: '2026-12-10',
    interview_stage: 'Technical',
    interview_notes: 'Asked about React',
    raw_jd: 'Build modern web apps',
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-02T09:00:00.000Z',
    ...overrides,
  };
}

describe('LOCAL_ARCHIVE_LIMITS', () => {
  it('exposes the expected local archive limits', () => {
    expect(LOCAL_ARCHIVE_LIMITS).toEqual({
      MAX_ARCHIVES: 50,
      MAX_ITEMS: 1000,
      MAX_BODY_BYTES: 3670016,
      MAX_TOTAL_BYTES: 26214400,
    });
  });
});

describe('utf8ByteLength and importBodyBytes', () => {
  it('counts ASCII, multibyte characters, and emoji in UTF-8 bytes', () => {
    expect(utf8ByteLength('hello')).toBe(5);
    expect(utf8ByteLength('₱')).toBe(3);
    expect(utf8ByteLength('🚀')).toBe(4);
    expect(utf8ByteLength('a₱🚀')).toBe(8);
  });

  it('computes importBodyBytes matching JSON.stringify({ name, created_at, items })', () => {
    const item = sanitizeLocalItem(makeApp());
    expect(item.ok).toBe(true);
    if (!item.ok) return;

    const name = 'Q4 🚀';
    const createdAt = '2026-12-20T00:00:00.000Z';
    const expected = Buffer.byteLength(
      JSON.stringify({ name, created_at: createdAt, items: [item.item] }),
      'utf8'
    );
    expect(importBodyBytes(name, createdAt, [item.item])).toBe(expected);
  });
});

describe('sanitizeLocalItem', () => {
  it('keeps valid fields and drops extra server-only keys', () => {
    const raw = makeApp({
      user_id: 'user-123',
      reminder_enabled: true,
      next_action_reminder_sent: true,
      unknown_extra: 'drop-me',
    });

    const res = sanitizeLocalItem(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.item.company_name).toBe('Acme Corp');
    expect(res.item.role).toBe('Frontend Engineer');
    expect((res.item as Record<string, unknown>).user_id).toBeUndefined();
    expect((res.item as Record<string, unknown>).reminder_enabled).toBeUndefined();
    expect((res.item as Record<string, unknown>).next_action_reminder_sent).toBeUndefined();
    expect((res.item as Record<string, unknown>).unknown_extra).toBeUndefined();
  });

  it('omits null tech_stack and null cover_letter_sent so archiveImportSchema accepts them', () => {
    const res = sanitizeLocalItem(
      makeApp({
        tech_stack: null,
        cover_letter_sent: null,
        role_fit: Number.NaN,
        culture_fit: 'bad',
        notes: 12345,
      })
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect('tech_stack' in res.item).toBe(false);
    expect('cover_letter_sent' in res.item).toBe(false);
    expect(res.item.role_fit).toBeNull();
    expect(res.item.culture_fit).toBeNull();
    expect(res.item.notes).toBeNull();

    const schemaCheck = archiveImportSchema.safeParse({
      name: 'x',
      items: [res.item],
    });
    expect(schemaCheck.success).toBe(true);
  });

  it('rejects missing or over-limit fields', () => {
    expect(sanitizeLocalItem(makeApp({ id: 123 })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ id: 'x'.repeat(101) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ company_name: '   ' })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ company_name: 'c'.repeat(501) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ role: '' })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ role: 'r'.repeat(501) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ location: 'l'.repeat(501) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ date_applied: 'd'.repeat(65) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ notes: 'n'.repeat(20001) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ interview_notes: 'i'.repeat(20001) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ raw_jd: 'j'.repeat(50001) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ job_link: 'u'.repeat(2001) })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ tech_stack: Array(101).fill('ts') })).ok).toBe(false);
    expect(sanitizeLocalItem(makeApp({ tech_stack: ['t'.repeat(201)] })).ok).toBe(false);
  });

  it('maintains parity with archiveImportSchema for valid and over-limit fixtures', () => {
    const validFixtures = [
      makeApp(),
      makeApp({ tech_stack: null, cover_letter_sent: null }),
      makeApp({
        salary_range: null,
        currency: null,
        date_applied: null,
        next_action_date: null,
        job_link: null,
        raw_jd: null,
      }),
      makeApp({ tech_stack: [1, true, 'React'] }),
    ];

    for (const fixture of validFixtures) {
      const sanitized = sanitizeLocalItem(fixture);
      expect(sanitized.ok).toBe(true);
      if (!sanitized.ok) continue;
      const parsed = archiveImportSchema.safeParse({
        name: 'x',
        items: [sanitized.item],
      });
      expect(parsed.success).toBe(true);
    }

    const overLimitFixtures = [
      makeApp({ id: 'a'.repeat(101) }),
      makeApp({ company_name: 'a'.repeat(501) }),
      makeApp({ role: 'a'.repeat(501) }),
      makeApp({ salary_range: 'a'.repeat(501) }),
      makeApp({ date_applied: 'a'.repeat(65) }),
      makeApp({ notes: 'a'.repeat(20001) }),
      makeApp({ interview_notes: 'a'.repeat(20001) }),
      makeApp({ raw_jd: 'a'.repeat(50001) }),
      makeApp({ job_link: 'a'.repeat(2001) }),
      makeApp({ tech_stack: Array(101).fill('x') }),
      makeApp({ tech_stack: ['a'.repeat(201)] }),
    ];

    for (const fixture of overLimitFixtures) {
      expect(sanitizeLocalItem(fixture).ok).toBe(false);
      expect(
        archiveImportSchema.safeParse({
          name: 'x',
          items: [fixture],
        }).success
      ).toBe(false);
    }
  });
});

describe('prepareLocalArchive', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  const newId = () => 'local_arc_test_1';

  it('prepares a valid archive preserving app order, deduping ids, and computing sizes', () => {
    const app1 = makeApp({ id: 'id-1', company_name: 'First' });
    const app2 = makeApp({ id: 'id-2', company_name: 'Second' });
    const app3 = makeApp({ id: 'id-3', company_name: 'Third' });

    const res = prepareLocalArchive({
      apps: [app1, app2, app3],
      ids: ['id-3', 'id-1', 'id-3', 'missing-id'],
      name: '  Q4   Archive  ',
      existingCount: 2,
      existingTotalBytes: 1000,
      now,
      newId,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.meta.id).toBe('local_arc_test_1');
    expect(res.meta.name).toBe('Q4 Archive');
    expect(res.meta.item_count).toBe(2);
    expect(res.meta.created_at).toBe('2026-12-20T12:00:00.000Z');
    expect(res.meta.size_bytes).toBe(utf8ByteLength(JSON.stringify(res.archive.items)));
    expect(res.archive.schema_version).toBe(1);
    expect(res.archive.items.map((i) => i.id)).toEqual(['id-1', 'id-3']);
  });

  it('returns name error for empty or > 60 char names', () => {
    const resEmpty = prepareLocalArchive({
      apps: [makeApp()],
      ids: null,
      name: '   ',
      existingCount: 0,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(resEmpty.ok).toBe(false);
    if (!resEmpty.ok) expect(resEmpty.code).toBe('name');

    const resLong = prepareLocalArchive({
      apps: [makeApp()],
      ids: null,
      name: 'a'.repeat(61),
      existingCount: 0,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(resLong.ok).toBe(false);
    if (!resLong.ok) expect(resLong.code).toBe('name');
  });

  it('returns archive_limit when existingCount >= 50', () => {
    const res = prepareLocalArchive({
      apps: [makeApp()],
      ids: null,
      name: 'Batch',
      existingCount: 50,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('archive_limit');
  });

  it('returns empty when no matching applications are found', () => {
    const res = prepareLocalArchive({
      apps: [makeApp({ id: 'id-1' })],
      ids: ['missing'],
      name: 'Batch',
      existingCount: 0,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('empty');
  });

  it('returns item_limit when more than 1000 applications are selected', () => {
    const apps = Array.from({ length: 1001 }, (_, i) => makeApp({ id: `id-${i}` }));
    const res = prepareLocalArchive({
      apps,
      ids: null,
      name: 'Too Many',
      existingCount: 0,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('item_limit');
  });

  it('returns invalid_items naming the first bad application and counting remaining bad items', () => {
    const bad1 = makeApp({ id: 'b1', company_name: 'BadCo', role: 'Dev', notes: 'x'.repeat(20001) });
    const bad2 = makeApp({ id: 'b2', company_name: 'OtherCo', role: 'QA', job_link: 'x'.repeat(2001) });
    const res = prepareLocalArchive({
      apps: [makeApp(), bad1, bad2],
      ids: null,
      name: 'Batch',
      existingCount: 0,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('invalid_items');
      expect(res.error).toContain('BadCo - Dev');
      expect(res.error).toContain('and 1 more');
    }
  });

  it('returns archive_too_large when importBodyBytes exceeds MAX_BODY_BYTES', () => {
    const bigApps = Array.from({ length: 80 }, (_, i) =>
      makeApp({ id: `big-${i}`, raw_jd: 'x'.repeat(48000) })
    );
    const res = prepareLocalArchive({
      apps: bigApps,
      ids: null,
      name: 'Huge',
      existingCount: 0,
      existingTotalBytes: 0,
      now,
      newId,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('archive_too_large');
  });

  it('returns storage_limit when existingTotalBytes + size_bytes exceeds 25 MB', () => {
    const res = prepareLocalArchive({
      apps: [makeApp()],
      ids: null,
      name: 'Over Quota',
      existingCount: 1,
      existingTotalBytes: LOCAL_ARCHIVE_LIMITS.MAX_TOTAL_BYTES,
      now,
      newId,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('storage_limit');
  });
});

describe('planLocalRestore', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  let seq = 0;
  const newId = () => `local_restored_${++seq}`;

  it('deduplicates against existing apps and within-archive items including null dates', () => {
    const existing = [
      makeApp({ company_name: 'Acme Corp', role: 'Frontend Engineer', date_applied: '2026-12-01' }),
      makeApp({ company_name: 'NullDateCo', role: 'Backend', date_applied: null }),
    ];

    const items = [
      makeApp({ id: 'old-1', company_name: 'acme corp', role: 'frontend engineer', date_applied: '2026-12-01' }),
      makeApp({ id: 'old-2', company_name: 'nulldateco', role: 'backend', date_applied: 'invalid-date' }),
      makeApp({ id: 'old-3', company_name: 'NewCo', role: 'SRE', date_applied: '2026-12-05' }),
      makeApp({ id: 'old-4', company_name: 'newco', role: 'sre', date_applied: '2026-12-05' }),
      { id: 'bad', company_name: '', role: 'Broken' },
    ];

    seq = 0;
    const plan = planLocalRestore(items, existing, { now, newId });
    expect(plan.skipped).toBe(4);
    expect(plan.toInsert).toHaveLength(1);
    expect(plan.toInsert[0].id).toBe('local_restored_1');
    expect(plan.toInsert[0].company_name).toBe('NewCo');
  });

  it('coerces invalid status, priority, dates, and clamps future created_at', () => {
    seq = 0;
    const plan = planLocalRestore(
      [
        makeApp({
          status: 'unknown_status',
          priority: 'urgent',
          date_applied: '2026-02-30',
          next_action_date: '2026-12-15T10:00:00Z',
          created_at: '2099-01-01T00:00:00.000Z',
          currency: '',
        }),
      ],
      [],
      { now, newId }
    );

    expect(plan.skipped).toBe(0);
    expect(plan.toInsert).toHaveLength(1);
    const row = plan.toInsert[0];
    expect(row.status).toBe('draft');
    expect(row.priority).toBeNull();
    expect(row.date_applied).toBeNull();
    expect(row.next_action_date).toBe('2026-12-15');
    expect(row.created_at).toBe('2026-12-20T12:00:00.000Z');
    expect(row.updated_at).toBe('2026-12-20T12:00:00.000Z');
    expect(row.currency).toBe('PHP');
    expect(row.reminder_enabled).toBe(false);
    expect(row.next_action_reminder_sent).toBe(false);
  });
});

describe('classifyImportResponse', () => {
  it('classifies HTTP status codes and messages', () => {
    expect(classifyImportResponse(201)).toBe('imported');
    expect(classifyImportResponse(400, 'Invalid import payload')).toBe('skip');
    expect(classifyImportResponse(413, 'Archive storage limit reached (25 MB total)')).toBe('stop');
    expect(classifyImportResponse(413, 'Archive exceeds 8 MB size limit')).toBe('skip');
    expect(classifyImportResponse(413, 'Request payload too large')).toBe('skip');
    expect(classifyImportResponse(409, 'Archive limit reached (max 50)')).toBe('stop');
    expect(classifyImportResponse(401, 'Unauthorized')).toBe('stop');
    expect(classifyImportResponse(500, 'Internal server error')).toBe('stop');
    expect(classifyImportResponse(null)).toBe('stop');
  });
});

describe('planMigrationCleanup', () => {
  it('plans cleanup across all outcome combinations', () => {
    expect(
      planMigrationCleanup({
        appsOk: true,
        archiveOutcomes: [
          { id: 'a1', outcome: 'imported' },
          { id: 'a2', outcome: 'imported' },
        ],
      })
    ).toEqual({
      clearApplications: true,
      deleteArchiveIds: ['a1', 'a2'],
      keptArchiveIds: [],
      clearEverything: true,
    });

    expect(
      planMigrationCleanup({
        appsOk: true,
        archiveOutcomes: [
          { id: 'a1', outcome: 'imported' },
          { id: 'a2', outcome: 'skip' },
        ],
      })
    ).toEqual({
      clearApplications: true,
      deleteArchiveIds: ['a1'],
      keptArchiveIds: ['a2'],
      clearEverything: false,
    });

    expect(
      planMigrationCleanup({
        appsOk: true,
        archiveOutcomes: [
          { id: 'a1', outcome: 'imported' },
          { id: 'a2', outcome: 'stop' },
          { id: 'a3', outcome: 'not_attempted' },
        ],
      })
    ).toEqual({
      clearApplications: true,
      deleteArchiveIds: ['a1'],
      keptArchiveIds: ['a2', 'a3'],
      clearEverything: false,
    });

    expect(
      planMigrationCleanup({
        appsOk: false,
        archiveOutcomes: [{ id: 'a1', outcome: 'not_attempted' }],
      })
    ).toEqual({
      clearApplications: false,
      deleteArchiveIds: [],
      keptArchiveIds: ['a1'],
      clearEverything: false,
    });

    expect(
      planMigrationCleanup({
        appsOk: null,
        archiveOutcomes: [],
      })
    ).toEqual({
      clearApplications: false,
      deleteArchiveIds: [],
      keptArchiveIds: [],
      clearEverything: true,
    });

    expect(
      planMigrationCleanup({
        appsOk: null,
        archiveOutcomes: [{ id: 'a1', outcome: 'imported' }],
      })
    ).toEqual({
      clearApplications: false,
      deleteArchiveIds: ['a1'],
      keptArchiveIds: [],
      clearEverything: true,
    });
  });
});

describe('prepareArchiveImport', () => {
  const nowIso = '2026-12-20T12:00:00.000Z';

  it('builds a valid import payload that passes archiveImportSchema', () => {
    const res = prepareArchiveImport(
      {
        id: 'local_arc_1',
        name: '  Q4   Batch  ',
        created_at: '2026-12-19T10:00:00.000Z',
        items: [makeApp({ tech_stack: null, cover_letter_sent: null, user_id: 'drop' })],
      },
      nowIso
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.payload.name).toBe('Q4 Batch');
    expect(res.payload.created_at).toBe('2026-12-19T10:00:00.000Z');
    expect(res.payload.items).toHaveLength(1);
    expect(archiveImportSchema.safeParse(res.payload).success).toBe(true);
  });

  it('falls back name to Local archive and omits invalid or future created_at', () => {
    const res = prepareArchiveImport(
      {
        name: '   ',
        created_at: '2099-01-01T00:00:00.000Z',
        items: [makeApp()],
      },
      nowIso
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.payload.name).toBe('Local archive');
    expect('created_at' in res.payload).toBe(false);
    expect(archiveImportSchema.safeParse(res.payload).success).toBe(true);

    const badDate = prepareArchiveImport(
      {
        name: 'Test',
        created_at: 'not-a-date',
        items: [makeApp()],
      },
      nowIso
    );
    expect(badDate.ok).toBe(true);
    if (!badDate.ok) return;
    expect('created_at' in badDate.payload).toBe(false);
    expect(archiveImportSchema.safeParse(badDate.payload).success).toBe(true);
  });

  it('rejects empty, invalid items, > 1000 items, or oversized bodies', () => {
    expect(prepareArchiveImport(null, nowIso).ok).toBe(false);
    expect(prepareArchiveImport({ name: 'x', items: [] }, nowIso).ok).toBe(false);
    expect(prepareArchiveImport({ name: 'x', items: [makeApp({ company_name: '' })] }, nowIso).ok).toBe(false);
    expect(
      prepareArchiveImport(
        { name: 'x', items: Array.from({ length: 1001 }, (_, i) => makeApp({ id: `id-${i}` })) },
        nowIso
      ).ok
    ).toBe(false);
    expect(
      prepareArchiveImport(
        { name: 'x', items: Array.from({ length: 80 }, (_, i) => makeApp({ id: `b-${i}`, raw_jd: 'x'.repeat(48000) })) },
        nowIso
      ).ok
    ).toBe(false);
  });
});
