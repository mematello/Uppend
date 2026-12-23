import { NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';

export async function POST() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (!user || error) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  return NextResponse.json({
    error: 'STANDALONE_MATCH_RETIRED',
    message: 'Reload this page to match a resume as part of an extraction run.',
  }, { status: 410 });
}
