import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { createClient } from '../../../lib/supabase/server';
import { archiveCreateSchema, mapArchiveRpcError } from '../../../lib/utils/archive-schemas';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user || authError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('application_archives')
      .select('id, name, item_count, size_bytes, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Archives API] Failed to list archives:', error);
      return NextResponse.json({ error: 'Failed to load archives' }, { status: 500 });
    }

    return NextResponse.json({ data: data || [] });
  } catch (err) {
    console.error('[Archives API] Unexpected GET error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user || authError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = archiveCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('create_application_archive', {
      p_name: parsed.data.name,
      p_ids: parsed.data.ids ?? null,
      p_remove: parsed.data.remove ?? false,
    });

    if (error) {
      console.error('[Archives API] create_application_archive error:', error);
      const mapped = mapArchiveRpcError(error.message);
      return NextResponse.json({ error: mapped.error }, { status: mapped.status });
    }

    if (data && typeof data === 'object' && (data as { removed?: unknown }).removed === true) {
      revalidateTag(`applications-${user.id}`);
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    console.error('[Archives API] Unexpected POST error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
