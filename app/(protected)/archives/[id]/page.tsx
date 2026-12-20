import { createClient } from '../../../../lib/supabase/server';
import ArchiveDetailClient from './ArchiveDetailClient';

export default async function ArchiveDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <ArchiveDetailClient isLocal={!user} archiveId={id} />;
}
