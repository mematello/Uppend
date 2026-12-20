import { createClient } from '../../../lib/supabase/server';
import { ApplicationArchiveMeta } from '../../../lib/types';
import ArchivesClient from './ArchivesClient';

export default async function ArchivesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <ArchivesClient isLocal={true} initialArchives={[]} />;
  }

  const { data, error } = await supabase
    .from('application_archives')
    .select('id, name, item_count, size_bytes, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[Archives Page] Failed to load archives:', error);
    return (
      <ArchivesClient
        isLocal={false}
        initialArchives={[]}
        initialError="Failed to load archives"
      />
    );
  }

  return (
    <ArchivesClient
      isLocal={false}
      initialArchives={(data || []) as ApplicationArchiveMeta[]}
    />
  );
}
