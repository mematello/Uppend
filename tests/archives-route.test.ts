import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { revalidateTag } from 'next/cache';
import { GET as listArchives, POST as createArchive } from '../app/api/archives/route';
import { GET as getArchive, DELETE as deleteArchive } from '../app/api/archives/[id]/route';
import { POST as importArchive } from '../app/api/archives/import/route';
import { createClient } from '../lib/supabase/server';

vi.mock('../lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
}));

const VALID_UUID = '123e4567-e89b-12d3-a456-426614174000';
const USER_ID = 'user-123';

function makeJsonRequest(url: string, body: unknown, method = 'POST'): Request {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('Archives API Routes', () => {
  let mockGetUser: ReturnType<typeof vi.fn>;
  let mockRpc: ReturnType<typeof vi.fn>;
  let mockFrom: ReturnType<typeof vi.fn>;
  let mockSelect: ReturnType<typeof vi.fn>;
  let mockDelete: ReturnType<typeof vi.fn>;
  let mockEqCalls: Array<[string, unknown]>;
  let mockOrder: ReturnType<typeof vi.fn>;
  let mockMaybeSingle: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockEqCalls = [];
    mockGetUser = vi.fn().mockResolvedValue({
      data: { user: { id: USER_ID } },
      error: null,
    });
    mockRpc = vi.fn().mockResolvedValue({
      data: {
        id: VALID_UUID,
        name: 'Q4 Batch',
        item_count: 2,
        created_at: '2026-12-20T00:00:00.000Z',
        removed: false,
      },
      error: null,
    });
    mockMaybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: VALID_UUID,
        name: 'Q4 Batch',
        item_count: 2,
        schema_version: 1,
        created_at: '2026-12-20T00:00:00.000Z',
        items: [],
      },
      error: null,
    });
    mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });

    const chain: Record<string, unknown> = {};
    chain.eq = vi.fn().mockImplementation((col: string, val: unknown) => {
      mockEqCalls.push([col, val]);
      return chain;
    });
    chain.order = mockOrder;
    chain.maybeSingle = mockMaybeSingle;
    chain.then = (resolve: (val: unknown) => unknown) =>
      Promise.resolve({ error: null }).then(resolve);

    mockSelect = vi.fn().mockReturnValue(chain);
    mockDelete = vi.fn().mockReturnValue(chain);
    mockFrom = vi.fn().mockReturnValue({
      select: mockSelect,
      delete: mockDelete,
    });

    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: mockGetUser },
      rpc: mockRpc,
      from: mockFrom,
    } as unknown as Awaited<ReturnType<typeof createClient>>);
  });

  it('does not import revalidateTag in [id] or import routes', () => {
    const routeFiles = [
      'app/api/archives/[id]/route.ts',
      'app/api/archives/import/route.ts',
    ];
    for (const file of routeFiles) {
      const src = readFileSync(join(process.cwd(), file), 'utf8');
      expect(src).not.toContain('revalidateTag');
    }
  });

  describe('401 unauthenticated on every route', () => {
    beforeEach(() => {
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    });

    it('returns 401 on GET /api/archives', async () => {
      const res = await listArchives();
      expect(res.status).toBe(401);
    });

    it('returns 401 on POST /api/archives', async () => {
      const res = await createArchive(makeJsonRequest('http://localhost/api/archives', { name: 'A' }));
      expect(res.status).toBe(401);
    });

    it('returns 401 on GET /api/archives/[id]', async () => {
      const res = await getArchive(new Request(`http://localhost/api/archives/${VALID_UUID}`), {
        params: Promise.resolve({ id: VALID_UUID }),
      });
      expect(res.status).toBe(401);
    });

    it('returns 401 on DELETE /api/archives/[id]', async () => {
      const res = await deleteArchive(
        new Request(`http://localhost/api/archives/${VALID_UUID}`, { method: 'DELETE' }),
        { params: Promise.resolve({ id: VALID_UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it('returns 401 on POST /api/archives/import', async () => {
      const res = await importArchive(
        makeJsonRequest('http://localhost/api/archives/import', {
          name: 'A',
          items: [{ id: '1', company_name: 'Acme', role: 'Engineer' }],
        })
      );
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/archives', () => {
    it('selects metadata with size_bytes (never items) and scopes to user_id', async () => {
      const res = await listArchives();
      expect(res.status).toBe(200);
      expect(mockFrom).toHaveBeenCalledWith('application_archives');
      expect(mockSelect).toHaveBeenCalledTimes(1);
      const selectedCols = mockSelect.mock.calls[0][0] as string;
      expect(selectedCols).not.toContain('items');
      expect(selectedCols).toContain('id');
      expect(selectedCols).toContain('name');
      expect(selectedCols).toContain('item_count');
      expect(selectedCols).toContain('size_bytes');
      expect(selectedCols).toContain('created_at');
      expect(mockEqCalls).toContainEqual(['user_id', USER_ID]);
    });
  });

  describe('POST /api/archives', () => {
    it('passes p_name, p_ids, and p_remove=false by default without revalidating tag', async () => {
      const res = await createArchive(
        makeJsonRequest('http://localhost/api/archives', {
          name: 'Q4 Batch',
          ids: [VALID_UUID],
        })
      );
      expect(res.status).toBe(201);
      expect(mockRpc).toHaveBeenCalledWith('create_application_archive', {
        p_name: 'Q4 Batch',
        p_ids: [VALID_UUID],
        p_remove: false,
      });
      expect(revalidateTag).not.toHaveBeenCalled();
    });

    it('passes p_remove=true and calls revalidateTag when removed is true', async () => {
      mockRpc.mockResolvedValueOnce({
        data: {
          id: VALID_UUID,
          name: 'Q4 Batch',
          item_count: 2,
          created_at: '2026-12-20T00:00:00.000Z',
          removed: true,
        },
        error: null,
      });

      const res = await createArchive(
        makeJsonRequest('http://localhost/api/archives', {
          name: 'Q4 Batch',
          remove: true,
        })
      );
      expect(res.status).toBe(201);
      expect(mockRpc).toHaveBeenCalledWith('create_application_archive', {
        p_name: 'Q4 Batch',
        p_ids: null,
        p_remove: true,
      });
      expect(revalidateTag).toHaveBeenCalledWith(`applications-${USER_ID}`);
    });

    it.each([
      { code: 'not_authenticated', status: 401 },
      { code: 'invalid_name', status: 400 },
      { code: 'invalid_items', status: 400 },
      { code: 'empty_archive', status: 400 },
      { code: 'archive_not_found', status: 404 },
      { code: 'archive_limit', status: 409 },
      { code: 'item_limit', status: 413 },
      { code: 'archive_too_large', status: 413 },
      { code: 'storage_limit', status: 413 },
    ])('maps RPC error $code to HTTP $status', async ({ code, status }) => {
      mockRpc.mockResolvedValueOnce({ data: null, error: { message: code } });
      const res = await createArchive(
        makeJsonRequest('http://localhost/api/archives', { name: 'Batch' })
      );
      expect(res.status).toBe(status);
    });

    it('returns generic 500 message on unknown RPC error without leaking details', async () => {
      mockRpc.mockResolvedValueOnce({
        data: null,
        error: { message: 'secret_internal_pg_constraint_xyz' },
      });
      const res = await createArchive(
        makeJsonRequest('http://localhost/api/archives', { name: 'Batch' })
      );
      const body = await res.json();
      expect(res.status).toBe(500);
      expect(body.error).toBe('Internal server error');
      expect(JSON.stringify(body)).not.toContain('secret_internal_pg_constraint_xyz');
    });
  });

  describe('GET & DELETE /api/archives/[id]', () => {
    it('returns 400 for non-UUID id on GET and DELETE', async () => {
      const getRes = await getArchive(new Request('http://localhost/api/archives/not-a-uuid'), {
        params: Promise.resolve({ id: 'not-a-uuid' }),
      });
      expect(getRes.status).toBe(400);

      const delRes = await deleteArchive(
        new Request('http://localhost/api/archives/not-a-uuid', { method: 'DELETE' }),
        { params: Promise.resolve({ id: 'not-a-uuid' }) }
      );
      expect(delRes.status).toBe(400);
    });

    it('scopes DELETE by both id and user_id', async () => {
      const res = await deleteArchive(
        new Request(`http://localhost/api/archives/${VALID_UUID}`, { method: 'DELETE' }),
        { params: Promise.resolve({ id: VALID_UUID }) }
      );
      expect(res.status).toBe(200);
      expect(mockFrom).toHaveBeenCalledWith('application_archives');
      expect(mockDelete).toHaveBeenCalledTimes(1);
      expect(mockEqCalls).toContainEqual(['id', VALID_UUID]);
      expect(mockEqCalls).toContainEqual(['user_id', USER_ID]);
    });
  });

  describe('POST /api/archives/import', () => {
    it('returns 413 when raw body exceeds 4 MB before JSON.parse', async () => {
      const oversized = 'x'.repeat(4 * 1024 * 1024 + 1);
      const req = new Request('http://localhost/api/archives/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: oversized,
      });
      const res = await importArchive(req);
      expect(res.status).toBe(413);
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it('calls import_application_archive rpc and maps errors', async () => {
      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'invalid_items' } });
      const res = await importArchive(
        makeJsonRequest('http://localhost/api/archives/import', {
          name: 'Local Archive',
          items: [{ id: 'local_1', company_name: 'Acme', role: 'Engineer' }],
        })
      );
      expect(res.status).toBe(400);
      expect(mockRpc).toHaveBeenCalledWith('import_application_archive', {
        p_name: 'Local Archive',
        p_items: [{ id: 'local_1', company_name: 'Acme', role: 'Engineer' }],
        p_created_at: null,
      });
    });
  });
});
