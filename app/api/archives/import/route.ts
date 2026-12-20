import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';
import { archiveImportSchema, mapArchiveRpcError } from '../../../../lib/utils/archive-schemas';

// Keep below Vercel's 4.5 MB serverless request body limit
const MAX_IMPORT_BODY_BYTES = 4 * 1024 * 1024;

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

    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_IMPORT_BODY_BYTES) {
      return NextResponse.json({ error: 'Request payload too large' }, { status: 413 });
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = archiveImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid import payload' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('import_application_archive', {
      p_name: parsed.data.name,
      p_items: parsed.data.items,
      p_created_at: parsed.data.created_at ?? null,
    });

    if (error) {
      console.error('[Archives API] import_application_archive error:', error);
      const mapped = mapArchiveRpcError(error.message);
      return NextResponse.json({ error: mapped.error }, { status: mapped.status });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    console.error('[Archives API] Unexpected import POST error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
