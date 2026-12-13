import { unstable_cache } from 'next/cache';
import { createServiceClient } from '../supabase/serviceClient';
import { DASHBOARD_COLUMNS, DashboardApplication } from '../types';

export function getCachedApplications(userId: string): Promise<DashboardApplication[]> {
  return unstable_cache(
    async () => {
      // Using service client because cookies() cannot be used inside unstable_cache
      const supabase = createServiceClient();
      const { data, error } = await supabase
        .from('applications')
        .select(DASHBOARD_COLUMNS.join(','))
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as unknown as DashboardApplication[];
    },
    [`applications-dashboard-${userId}`],
    { tags: [`applications-${userId}`], revalidate: 60 }
  )();
}
