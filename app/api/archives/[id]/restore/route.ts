import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { createClient } from '../../../../../lib/supabase/server';
import { mapArchiveRpcError } from '../../../../../lib/utils/archive-schemas';

const uuidSchema = z.string().uuid();

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user || authError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid archive ID' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('restore_application_archive', {
      p_id: id,
    });

    if (error) {
      console.error('[Archives API] restore_application_archive error:', error);
      const mapped = mapArchiveRpcError(error.message);
      return NextResponse.json({ error: mapped.error }, { status: mapped.status });
    }

    revalidateTag(`applications-${user.id}`);

    return NextResponse.json({ data });
  } catch (err) {
    console.error('[Archives API] Unexpected restore POST error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
