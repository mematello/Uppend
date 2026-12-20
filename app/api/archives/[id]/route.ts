import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '../../../../lib/supabase/server';

const uuidSchema = z.string().uuid();

export async function GET(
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

    const { data, error } = await supabase
      .from('application_archives')
      .select('id, name, item_count, schema_version, created_at, items')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('[Archives API] Failed to fetch archive:', error);
      return NextResponse.json({ error: 'Failed to load archive' }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'Archive not found' }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error('[Archives API] Unexpected GET [id] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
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

    const { error } = await supabase
      .from('application_archives')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('[Archives API] Failed to delete archive:', error);
      return NextResponse.json({ error: 'Failed to delete archive' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Archives API] Unexpected DELETE [id] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
