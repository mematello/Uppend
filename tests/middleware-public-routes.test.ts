import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '../middleware';

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    },
  })),
}));

describe('Middleware Public Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows unauthenticated /api/reengagement through (200, no redirect, no 401)', async () => {
    const req = new NextRequest('http://localhost/api/reengagement?token=abc&action=snooze');
    const res = await middleware(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it.each([
    '/api/reengagementx',
    '/api/reengagement/x',
    '/api/extract',
  ])('returns 401 for unauthenticated %s', async (pathname) => {
    const req = new NextRequest(`http://localhost${pathname}`);
    const res = await middleware(req);

    expect(res.status).toBe(401);
  });

  it('redirects unauthenticated /settings to /login', async () => {
    const req = new NextRequest('http://localhost/settings');
    const res = await middleware(req);

    expect(res.status).toBe(307);
    const location = res.headers.get('location');
    expect(location).not.toBeNull();
    expect(new URL(location!).pathname).toBe('/login');
  });

  it.each([
    '/archives',
    '/archives/abc-123',
  ])('allows unauthenticated %s through as public route', async (pathname) => {
    const req = new NextRequest(`http://localhost${pathname}`);
    const res = await middleware(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it.each([
    '/archives/',
    '/archivesx',
    '/archives/a/b',
  ])('redirects unauthenticated %s to /login', async (pathname) => {
    const req = new NextRequest(`http://localhost${pathname}`);
    const res = await middleware(req);

    expect(res.status).toBe(307);
    const location = res.headers.get('location');
    expect(location).not.toBeNull();
    expect(['/login', '/login/']).toContain(new URL(location!).pathname);
  });
});
