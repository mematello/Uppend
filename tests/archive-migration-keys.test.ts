import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARCHIVE_FIELDS } from '../lib/types';

function loadMigrations(): Array<{ name: string; sql: string }> {
  const dir = join(process.cwd(), 'supabase/migrations');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((name) => ({
      name,
      sql: readFileSync(join(dir, name), 'utf8'),
    }));
}

function findLatestMigrationDefining(
  migrations: Array<{ name: string; sql: string }>,
  fnName: string
): { name: string; sql: string } {
  const pattern = new RegExp(`create or replace function public\\.${fnName}\\b`, 'i');
  const matches = migrations.filter((m) => pattern.test(m.sql));
  if (matches.length === 0) {
    throw new Error(`No migration defines public.${fnName}`);
  }
  return matches[matches.length - 1];
}

const EXCLUDED_KEYS = [
  'user_id',
  'extraction_confidence',
  'reminder_enabled',
  'next_action_reminder_sent',
];

describe('application_archives migration key parity', () => {
  const migrations = loadMigrations();

  it('matches ARCHIVE_FIELDS (including raw_jd) in the latest create_application_archive', () => {
    const latestCreate = findLatestMigrationDefining(migrations, 'create_application_archive');
    const blocks = [
      ...latestCreate.sql.matchAll(
        /jsonb_agg\(\s*jsonb_build_object\(([\s\S]*?)\)\s*order by/gi
      ),
    ];
    expect(blocks.length).toBeGreaterThan(0);

    for (const match of blocks) {
      const keys = [...match[1].matchAll(/'([a-z_]+)'\s*,\s*a\.[a-z_]+/g)].map((m) => m[1]);
      expect([...keys].sort()).toEqual([...ARCHIVE_FIELDS].sort());
      expect(keys).toContain('raw_jd');
      for (const excluded of EXCLUDED_KEYS) {
        expect(keys).not.toContain(excluded);
      }
    }
  });

  it('matches ARCHIVE_FIELDS (including raw_jd) in the latest import_application_archive', () => {
    const latestImport = findLatestMigrationDefining(migrations, 'import_application_archive');
    const importFnMatch = latestImport.sql.match(
      /create or replace function public\.import_application_archive[\s\S]*?where kv\.key = any\(array\[([\s\S]*?)\]\)/i
    );
    expect(importFnMatch).not.toBeNull();
    const keys = [...importFnMatch![1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);

    expect([...keys].sort()).toEqual([...ARCHIVE_FIELDS].sort());
    expect(keys).toContain('raw_jd');
    for (const excluded of EXCLUDED_KEYS) {
      expect(keys).not.toContain(excluded);
    }
  });

  it('revokes/grants execute for create, import, and restore and drops old 2-arg create', () => {
    const latest = findLatestMigrationDefining(migrations, 'create_application_archive');
    expect(latest.sql).toMatch(/drop function public\.create_application_archive\(text,\s*uuid\[\]\);/i);

    expect(latest.sql).toMatch(
      /revoke execute on function public\.create_application_archive\(text,\s*uuid\[\],\s*boolean\) from public,\s*anon,\s*authenticated;/i
    );
    expect(latest.sql).toMatch(
      /grant execute on function public\.create_application_archive\(text,\s*uuid\[\],\s*boolean\) to authenticated;/i
    );

    expect(latest.sql).toMatch(
      /revoke execute on function public\.import_application_archive\(text,\s*jsonb,\s*timestamptz\) from public,\s*anon,\s*authenticated;/i
    );
    expect(latest.sql).toMatch(
      /grant execute on function public\.import_application_archive\(text,\s*jsonb,\s*timestamptz\) to authenticated;/i
    );

    expect(latest.sql).toMatch(
      /revoke execute on function public\.restore_application_archive\(uuid\) from public,\s*anon,\s*authenticated;/i
    );
    expect(latest.sql).toMatch(
      /grant execute on function public\.restore_application_archive\(uuid\) to authenticated;/i
    );
  });
});
