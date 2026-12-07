import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '../app/auth/callback/route';
import { createClient } from '../lib/supabase/server';

vi.mock('../lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

type MockSupabase = {
  auth: {
    exchangeCodeForSession: ReturnType<typeof vi.fn>;
  };
};

describe('/auth/callback route', () => {
  let mockExchangeCodeForSession: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockExchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    const mockClient: MockSupabase = {
      auth: {
        exchangeCodeForSession: mockExchangeCodeForSession,
      },
    };
    vi.mocked(createClient).mockResolvedValue(
      mockClient as unknown as Awaited<ReturnType<typeof createClient>>
    );
  });

  it('(a) redirects to /migrate?intent=signup when code=abc and intent=signup', async () => {
    const req = new Request('https://example.test/auth/callback?code=abc&intent=signup');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/migrate');
    expect(location.searchParams.get('intent')).toBe('signup');
    expect(Array.from(location.searchParams.keys())).toEqual(['intent']);
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('(b) redirects to /migrate?intent=login when code=abc and intent=login', async () => {
    const req = new Request('https://example.test/auth/callback?code=abc&intent=login');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/migrate');
    expect(location.searchParams.get('intent')).toBe('login');
    expect(Array.from(location.searchParams.keys())).toEqual(['intent']);
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('(c) redirects to /migrate when code=abc and no intent is provided', async () => {
    const req = new Request('https://example.test/auth/callback?code=abc');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/migrate');
    expect(Array.from(location.searchParams.keys())).toEqual([]);
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it.each([
    '@evil.com',
    '.evil.com',
    '//evil.com',
    'https://evil.com',
    '/\\evil.com',
    '/dashboard',
  ])('(d) ignores next=%s and redirects to /migrate?intent=signup', async (nextParam) => {
    const req = new Request(
      `https://example.test/auth/callback?code=abc&intent=signup&next=${encodeURIComponent(nextParam)}`
    );
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/migrate');
    expect(location.searchParams.get('intent')).toBe('signup');
    expect(Array.from(location.searchParams.keys())).toEqual(['intent']);
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('(e) rejects encoded intent=signup%26x=1 and redirects to /migrate with no params', async () => {
    const req = new Request('https://example.test/auth/callback?code=abc&intent=signup%26x=1');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/migrate');
    expect(location.searchParams.get('x')).toBeNull();
    expect(location.searchParams.get('intent')).toBeNull();
    expect(Array.from(location.searchParams.keys())).toEqual([]);
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('(f) redirects to /login?message=Bad%20code on exchange error', async () => {
    mockExchangeCodeForSession.mockResolvedValueOnce({
      error: { message: 'Bad code' },
    });
    const req = new Request('https://example.test/auth/callback?code=abc&intent=signup');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('message')).toBe('Bad code');
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('(g) encodes & and spaces in exchange error message so it round-trips', async () => {
    const rawError = 'Invalid code & expired token';
    mockExchangeCodeForSession.mockResolvedValueOnce({
      error: { message: rawError },
    });
    const req = new Request('https://example.test/auth/callback?code=abc');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('message')).toBe(rawError);
    expect(Array.from(location.searchParams.keys())).toEqual(['message']);
    expect(mockExchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('(h) redirects to /login with missing auth code message and does not call exchangeCodeForSession', async () => {
    const req = new Request('https://example.test/auth/callback?intent=signup');
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.host).toBe('example.test');
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('message')).toBe('Invalid or missing auth code');
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
  });
});
