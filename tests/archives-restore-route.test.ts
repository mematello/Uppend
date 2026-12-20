import { describe, it, expect, vi, beforeEach } from 'vitest';
import { revalidateTag } from 'next/cache';
import { POST as restoreArchive } from '../app/api/archives/[id]/restore/route';
import { createClient } from '../lib/supabase/server';

vi.mock('../lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
}));

const VALID_UUID = '123e4567-e89b-12d3-a456-426614174000';
const USER_ID = 'user-123';

describe('POST /api/archives/[id]/restore', () => {
  let mockGetUser: ReturnType<typeof vi.fn>;
  let mockRpc: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser = vi.fn().mockResolvedValue({
      data: { user: { id: USER_ID } },
      error: null,
    });
    mockRpc = vi.fn().mockResolvedValue({
      data: { inserted: 3, skipped: 1 },
      error: null,
    });

    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: mockGetUser },
      rpc: mockRpc,
    } as unknown as Awaited<ReturnType<typeof createClient>>);
  });

  it('returns 401 when unauthenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const res = await restoreArchive(
      new Request(`http://localhost/api/archives/${VALID_UUID}/restore`, { method: 'POST' }),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    expect(res.status).toBe(401);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('returns 400 for non-UUID id', async () => {
    const res = await restoreArchive(
      new Request('http://localhost/api/archives/not-a-uuid/restore', { method: 'POST' }),
      { params: Promise.resolve({ id: 'not-a-uuid' }) }
    );
    expect(res.status).toBe(400);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('calls restore_application_archive, revalidates applications tag, and returns inserted/skipped', async () => {
    const res = await restoreArchive(
      new Request(`http://localhost/api/archives/${VALID_UUID}/restore`, { method: 'POST' }),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mockRpc).toHaveBeenCalledWith('restore_application_archive', { p_id: VALID_UUID });
    expect(revalidateTag).toHaveBeenCalledWith(`applications-${USER_ID}`);
    expect(body).toEqual({ data: { inserted: 3, skipped: 1 } });
  });

  it.each([
    { code: 'archive_not_found', status: 404 },
    { code: 'storage_limit', status: 413 },
  ])('maps RPC error $code to HTTP $status without revalidating tag', async ({ code, status }) => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: code } });
    const res = await restoreArchive(
      new Request(`http://localhost/api/archives/${VALID_UUID}/restore`, { method: 'POST' }),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    expect(res.status).toBe(status);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('returns generic 500 message on unknown RPC error', async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'secret_internal_pg_error_xyz' },
    });
    const res = await restoreArchive(
      new Request(`http://localhost/api/archives/${VALID_UUID}/restore`, { method: 'POST' }),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    const body = await res.json();
    expect(res.status).toBe(500);
    expect(body.error).toBe('Internal server error');
    expect(JSON.stringify(body)).not.toContain('secret_internal_pg_error_xyz');
  });
});
