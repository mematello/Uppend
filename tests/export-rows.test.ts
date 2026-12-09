import { describe, it, expect } from 'vitest';
import { EXPORT_FIELDS, buildExportRows } from '../lib/utils/export-rows';
import type { Application } from '../lib/types';

const sampleApp: Partial<Application> = {
  company_name: 'Acme Corp',
  role: 'Software Engineer',
  status: 'applied',
  date_applied: '2026-10-01',
  location: null,
  salary_range: undefined,
  currency: 'USD',
  job_link: 'https://example.com/job',
  source: 'LinkedIn',
  recruiter_name: null,
  contact_info: null,
  next_action: 'Follow up',
  next_action_date: '2026-10-08',
  priority: 'high',
  role_fit: 5,
  culture_fit: 4,
  interview_stage: null,
  interview_notes: null,
  rejection_reason: null,
  notes: 'Great team',
  tech_stack: ['TypeScript', 'React', 'Next.js'],
  resume_version: 'v2',
  cover_letter_sent: false,
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-02T00:00:00Z',
  raw_jd: 'Full job description text',
};

describe('buildExportRows', () => {
  it('returns an empty array for empty input', () => {
    expect(buildExportRows([], 'csv')).toEqual([]);
    expect(buildExportRows([], 'json')).toEqual([]);
    expect(buildExportRows([], 'xlsx')).toEqual([]);
  });

  it('preserves exact EXPORT_FIELDS order and excludes raw_jd for csv and xlsx', () => {
    const csvRows = buildExportRows([sampleApp], 'csv');
    const xlsxRows = buildExportRows([sampleApp], 'xlsx');

    expect(Object.keys(csvRows[0])).toEqual([...EXPORT_FIELDS]);
    expect(Object.keys(xlsxRows[0])).toEqual([...EXPORT_FIELDS]);
    expect(csvRows[0]).not.toHaveProperty('raw_jd');
    expect(xlsxRows[0]).not.toHaveProperty('raw_jd');
  });

  it('joins tech_stack arrays with ", "', () => {
    const rows = buildExportRows([sampleApp], 'csv');
    expect(rows[0].tech_stack).toBe('TypeScript, React, Next.js');
  });

  it('converts null and undefined values to empty strings while preserving falsy booleans and numbers', () => {
    const rows = buildExportRows([{ ...sampleApp, role_fit: 0, cover_letter_sent: false }], 'csv');
    expect(rows[0].location).toBe('');
    expect(rows[0].salary_range).toBe('');
    expect(rows[0].role_fit).toBe(0);
    expect(rows[0].cover_letter_sent).toBe(false);
  });

  it('includes raw_jd only when format is json, defaulting falsy raw_jd to ""', () => {
    const jsonRows = buildExportRows([sampleApp, { ...sampleApp, raw_jd: null }], 'json');
    expect(Object.keys(jsonRows[0])).toEqual([...EXPORT_FIELDS, 'raw_jd']);
    expect(jsonRows[0].raw_jd).toBe('Full job description text');
    expect(jsonRows[1].raw_jd).toBe('');
  });
});
