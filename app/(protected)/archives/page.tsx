import { createClient } from '../../../lib/supabase/server';
import ArchivesClient from './ArchivesClient';

export default async function ArchivesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <ArchivesClient isLocal={!user} />;
}
