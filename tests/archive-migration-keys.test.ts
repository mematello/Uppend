import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARCHIVE_FIELDS } from '../lib/types';

describe('application_archives migration key parity', () => {
  const migrationPath = join(
    process.cwd(),
    'supabase/migrations/20261220000000_application_archives.sql'
  );
  const sql = readFileSync(migrationPath, 'utf8');

  it('matches ARCHIVE_FIELDS in create_application_archive jsonb_build_object', () => {
    const createFnMatch = sql.match(
      /create or replace function public\.create_application_archive[\s\S]*?jsonb_agg\(\s*jsonb_build_object\(([\s\S]*?)\)\s*order by/i
    );
    expect(createFnMatch).not.toBeNull();
    const block = createFnMatch![1];
    const keys = [...block.matchAll(/'([a-z_]+)'\s*,\s*a\.[a-z_]+/g)].map((m) => m[1]);

    expect([...keys].sort()).toEqual([...ARCHIVE_FIELDS].sort());
    expect(keys).not.toContain('user_id');
  });

  it('matches ARCHIVE_FIELDS in import_application_archive array literal', () => {
    const importFnMatch = sql.match(
      /create or replace function public\.import_application_archive[\s\S]*?where kv\.key = any\(array\[([\s\S]*?)\]\)/i
    );
    expect(importFnMatch).not.toBeNull();
    const arrayBlock = importFnMatch![1];
    const keys = [...arrayBlock.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);

    expect([...keys].sort()).toEqual([...ARCHIVE_FIELDS].sort());
    expect(keys).not.toContain('user_id');
  });

  it('does not reference raw_jd or extraction_confidence as SQL keys', () => {
    expect(sql).not.toContain("'raw_jd'");
    expect(sql).not.toContain("'extraction_confidence'");
  });
});
