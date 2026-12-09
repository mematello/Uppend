import type { Application } from '../types';

export const EXPORT_FIELDS = [
  'company_name',
  'role',
  'status',
  'date_applied',
  'location',
  'salary_range',
  'currency',
  'job_link',
  'source',
  'recruiter_name',
  'contact_info',
  'next_action',
  'next_action_date',
  'priority',
  'role_fit',
  'culture_fit',
  'interview_stage',
  'interview_notes',
  'rejection_reason',
  'notes',
  'tech_stack',
  'resume_version',
  'cover_letter_sent',
  'created_at',
  'updated_at',
] as const;

export type ExportFormat = 'csv' | 'json' | 'xlsx';

/** Shapes application rows for CSV, JSON, or XLSX export using the export allowlist. */
export function buildExportRows(
  apps: ReadonlyArray<Partial<Application>>,
  format: ExportFormat
): Record<string, unknown>[] {
  return apps.map((app) => {
    const processed: Record<string, unknown> = {};

    EXPORT_FIELDS.forEach((field) => {
      let val: unknown = app[field];

      if (field === 'tech_stack' && Array.isArray(val)) {
        val = val.join(', ');
      }

      processed[field] = val !== null && val !== undefined ? val : '';
    });

    if (format === 'json') {
      processed['raw_jd'] = app.raw_jd || '';
    }

    return processed;
  });
}
