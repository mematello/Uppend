export interface Profile {
  id: string;
  full_name: string | null;
  preferred_model: string | null;
  preferred_provider: string | null;
  reminder_timezone: string | null;
  reminder_send_time: string | null;
  daily_goal: number;
  daily_summary_enabled?: boolean;
  daily_summary_last_sent_date?: string | null;
  reengagement_status?: 'active' | 'paused_found_job' | 'snoozed';
  reengagement_snoozed_until?: string | null;
  reengagement_last_sent_date?: string | null;
  free_ai_uses_remaining?: number;
}

export interface Application {
  id: string;
  user_id: string;
  company_name: string;
  role: string;
  tech_stack: string[];
  salary_range: string | null;
  currency: string | null;
  location: string | null;
  source: string | null;
  recruiter_name: string | null;
  contact_info: string | null;
  notes: string | null;
  date_applied: string | null;
  status: string;
  job_link: string | null;
  priority: string | null;
  resume_version: string | null;
  cover_letter_sent: boolean;
  role_fit: number | null;
  culture_fit: number | null;
  rejection_reason: string | null;
  next_action: string | null;
  next_action_date: string | null;
  reminder_enabled: boolean;
  interview_stage: string | null;
  interview_notes: string | null;
  next_action_reminder_sent: boolean;
  raw_jd: string | null;
  created_at: string;
  updated_at: string;
}

export const DASHBOARD_COLUMNS = ['id','company_name','role','status','date_applied','role_fit','culture_fit','priority','job_link','created_at'] as const satisfies readonly (keyof Application)[];
export type DashboardApplication = Pick<Application, typeof DASHBOARD_COLUMNS[number]>;

export const ARCHIVE_FIELDS = [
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
] as const satisfies readonly (keyof Application)[];

export type ArchivedApplication = Pick<Application, typeof ARCHIVE_FIELDS[number]>;

export interface ApplicationArchiveMeta {
  id: string;
  name: string;
  item_count: number;
  size_bytes?: number;
  removed?: boolean;
  created_at: string;
}

export interface ApplicationArchive extends ApplicationArchiveMeta {
  items: ArchivedApplication[];
  schema_version: number;
}

export interface RestoreResult {
  inserted: number;
  skipped: number;
}

export interface Resume {
  id: string;
  user_id: string;
  version_label: string;
  storage_path: string;
  extracted_text: string | null;
  is_current: boolean;
  created_at: string;
}

export interface AIModel {
  name: string;
  description: string;
  dailyLimit: number;
  request_count: number;
  blocked_until: string | null;
  is_preferred?: boolean;
}

export interface ApiKey {
  provider: string;
  created_at: string;
}
