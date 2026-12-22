import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const { mockRevalidateTag, mockGetUser, mockFrom } = vi.hoisted(() => ({
  mockRevalidateTag: vi.fn(),
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidateTag: mockRevalidateTag,
}));

vi.mock('../lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  })),
}));

import { POST } from '../app/api/applications/migrate/route';

function makeRequest(body: unknown): Request {
  return new NextRequest('http://localhost/api/applications/migrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function makeSelectBuilder(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    then: (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return builder;
}

function makeUpdateBuilder(result: { error: unknown }) {
  const builder: Record<string, unknown> = {
    update: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    then: (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return builder;
}

function makeInsertBuilder(result: { error: unknown }) {
  return {
    insert: vi.fn(async () => result),
  };
}

describe('POST /api/applications/migrate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });
  });

  it('returns 401 when no user is authenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } });

    const res = await POST(makeRequest({ applications: [{ company_name: 'Acme', role: 'Dev' }] }));
    expect(res.status).toBe(401);
  });

  it('returns 200 message for an empty applications array', async () => {
    const res = await POST(makeRequest({ applications: [] }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.message).toBe('No applications to migrate');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('inserts new applications, returns inserted count with failed_updates 0, and revalidates tag', async () => {
    const selectBuilder = makeSelectBuilder({ data: [], error: null });
    const insertBuilder = makeInsertBuilder({ error: null });
    mockFrom.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(insertBuilder);

    const res = await POST(
      makeRequest({
        applications: [
          { id: 'local_1', company_name: 'Acme', role: 'Frontend' },
          { id: 'local_2', company_name: 'Beta', role: 'Backend' },
        ],
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ success: true, inserted: 2, updated: 0, failed_updates: 0 });
    expect(mockRevalidateTag).toHaveBeenCalledWith('applications-user-1');
  });

  it('performs case-insensitive match with fill-in update and returns updated 1', async () => {
    const selectBuilder = makeSelectBuilder({
      data: [
        {
          id: 'srv-1',
          user_id: 'user-1',
          company_name: 'Acme Corp',
          role: 'Frontend Engineer',
          location: null,
          notes: 'existing notes',
        },
      ],
      error: null,
    });
    const updateBuilder = makeUpdateBuilder({ error: null });
    mockFrom.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(updateBuilder);

    const res = await POST(
      makeRequest({
        applications: [
          {
            id: 'local_1',
            company_name: 'acme corp',
            role: 'frontend engineer',
            location: 'Remote',
            notes: 'local notes should not overwrite',
          },
        ],
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ success: true, inserted: 0, updated: 1, failed_updates: 0 });
    expect(updateBuilder.update).toHaveBeenCalledWith({
      location: 'Remote',
    });
    expect(mockRevalidateTag).toHaveBeenCalledWith('applications-user-1');
  });

  it('returns 200 with failed_updates 1 when a per-row update fails', async () => {
    const selectBuilder = makeSelectBuilder({
      data: [
        {
          id: 'srv-1',
          user_id: 'user-1',
          company_name: 'Acme',
          role: 'Dev',
          location: null,
        },
      ],
      error: null,
    });
    const updateBuilder = makeUpdateBuilder({ error: { message: 'update failed' } });
    mockFrom.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(updateBuilder);

    const res = await POST(
      makeRequest({
        applications: [{ id: 'local_1', company_name: 'acme', role: 'dev', location: 'Manila' }],
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ success: true, inserted: 0, updated: 1, failed_updates: 1 });
    expect(mockRevalidateTag).toHaveBeenCalledWith('applications-user-1');
  });

  it('returns 500 when insert fails', async () => {
    const selectBuilder = makeSelectBuilder({ data: [], error: null });
    const insertBuilder = makeInsertBuilder({ error: { message: 'insert failed' } });
    mockFrom.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(insertBuilder);

    const res = await POST(
      makeRequest({
        applications: [{ id: 'local_1', company_name: 'Acme', role: 'Dev' }],
      })
    );

    expect(res.status).toBe(500);
    expect(mockRevalidateTag).not.toHaveBeenCalled();
  });
});
