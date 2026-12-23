import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createServerClient } from '@supabase/ssr';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { config, middleware } from '../middleware';

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }));

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: { getUser },
  })),
}));

describe('Middleware Public Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: null }, error: null });
  });

  it.each([
    ['GET', '/robots.txt'],
    ['HEAD', '/robots.txt?check=1'],
    ['GET', '/sitemap.xml?check=1'],
    ['HEAD', '/sitemap.xml'],
  ])('serves %s %s without initializing Supabase', async (method, path) => {
    const url = `http://localhost${path}`;
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    const res = await middleware(new NextRequest(url, { method }));
    expect(res.headers.get('x-middleware-next')).toBe('1');
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it.each([
    ['GET', '/robots.txt.bak'],
    ['GET', '/sitemap.xml.old'],
    ['GET', '/x/robots.txt'],
    ['GET', '/sitemap.xml/extra'],
    ['GET', '/Robots.txt'],
    ['GET', '/SITEMAP.XML'],
    ['GET', '/robots.txt/'],
    ['GET', '/%72obots.txt'],
    ['POST', '/robots.txt'],
    ['POST', '/sitemap.xml'],
  ])('preserves the guest redirect for %s %s', async (method, path) => {
    const url = `http://localhost${path}`;
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    const res = await middleware(new NextRequest(url, { method }));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get('location')!).pathname).toBe(path.endsWith('/') ? '/login/' : '/login');
    expect(getUser).toHaveBeenCalledOnce();
  });

  it.each([
    '/favicon.ico',
    '/icon.jpg',
    '/apple-icon.jpg',
    '/images/uppend-social-v1.png',
    '/_next/static/chunks/example.js',
    '/_next/image',
  ])('continues to skip middleware for %s', (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  });

  it('redirects a signed-in homepage visit to the dashboard', async () => {
    getUser.mockResolvedValueOnce({ data: { user: { id: 'synthetic-user' } }, error: null });
    const res = await middleware(new NextRequest('http://localhost/'));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get('location')!).pathname).toBe('/dashboard');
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
    '/api/robots.txt',
    '/api/sitemap.xml',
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
    '/',
    '/login',
    '/signup',
    '/privacy',
    '/terms',
    '/dashboard',
    '/new',
    '/applications/local_test_123',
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
