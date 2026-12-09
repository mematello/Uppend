import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '../app/api/models/route';
import { NextResponse } from 'next/server';

vi.mock('../lib/supabase/server', () => {
  return {
    createClient: () => ({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'test-user' } },
          error: null,
        }),
      },
      from: vi.fn().mockImplementation((table) => {
        if (globalThis.__mockFromOrder) {
          globalThis.__mockFromOrder.push(table);
        }
        const chain: any = {};
        chain.select = vi.fn().mockReturnValue(chain);
        chain.eq = vi.fn().mockReturnValue(chain);
        chain.then = (resolve: any, reject?: (reason?: unknown) => unknown) => {
          if (table === 'user_api_keys') {
            if (globalThis.__mockKeysPromise) {
              return globalThis.__mockKeysPromise.then(resolve, reject);
            }
            if (globalThis.__mockKeysResponse) {
              return resolve(globalThis.__mockKeysResponse);
            }
            return resolve({ data: globalThis.__mockKeysData || [], error: null });
          }
          return resolve({ data: null, error: null });
        };
        return chain;
      }),
    })
  };
});

vi.mock('../lib/supabase/serviceClient', () => {
  return {
    createServiceClient: () => ({
      from: vi.fn().mockImplementation((table) => {
        if (globalThis.__mockFromOrder) {
          globalThis.__mockFromOrder.push(table);
        }
        const chain: any = {};
        chain.select = vi.fn().mockReturnValue(chain);
        chain.eq = vi.fn().mockReturnValue(chain);
        chain.single = vi.fn().mockImplementation(() => {
          if (table === 'profiles') {
            if (globalThis.__mockProfilePromise) {
              return globalThis.__mockProfilePromise;
            }
            return Promise.resolve({ data: globalThis.__mockProfileData || {}, error: null });
          }
          return Promise.resolve({ data: null, error: null });
        });
        chain.then = (resolve: any, reject?: (reason?: unknown) => unknown) => {
          if (table === 'ai_model_usage' && globalThis.__mockUsagePromise) {
            return globalThis.__mockUsagePromise.then(resolve, reject);
          }
          return resolve({ data: [], error: null });
        };
        return chain;
      }),
    })
  };
});

declare global {
  var __mockKeysData: any[];
  var __mockProfileData: any;
  var __mockKeysResponse: { data: unknown; error: unknown } | undefined;
  var __mockKeysPromise: Promise<unknown> | undefined;
  var __mockProfilePromise: Promise<unknown> | undefined;
  var __mockUsagePromise: Promise<unknown> | undefined;
  var __mockFromOrder: string[] | undefined;
}

describe('Models Route GET', () => {
  beforeEach(() => {
    globalThis.__mockKeysData = [];
    globalThis.__mockProfileData = {};
    globalThis.__mockKeysResponse = undefined;
    globalThis.__mockKeysPromise = undefined;
    globalThis.__mockProfilePromise = undefined;
    globalThis.__mockUsagePromise = undefined;
    globalThis.__mockFromOrder = undefined;
  });

  it('No-key user: byokProviders empty, no Groq models, keeps preferredModel', async () => {
    globalThis.__mockKeysData = [];
    globalThis.__mockProfileData = { preferred_model: 'gemini-3-flash-preview' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(json.byokProviders).toEqual([]);
    expect(json.preferredModel).toBe('gemini-3-flash-preview');
    expect(json.data.length).toBeGreaterThan(0);
    // Should not contain any groq models because they have userSelectable: false
    const groqModels = json.data.filter((m: any) => m.name.startsWith('groq:'));
    expect(groqModels.length).toBe(0);
  });

  it('Google-only BYOK: byokProviders=[google], sees only google models', async () => {
    globalThis.__mockKeysData = [{ provider: 'google' }];
    globalThis.__mockProfileData = { preferred_model: 'gemini-3.5-flash' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(json.byokProviders).toEqual(['google']);
    expect(json.preferredModel).toBe('gemini-3.5-flash');
    expect(json.data.every((m: any) => !m.name.startsWith('groq:'))).toBe(true);
  });

  it('Groq-only BYOK: byokProviders=[groq], sees Groq models (even userSelectable:false)', async () => {
    globalThis.__mockKeysData = [{ provider: 'groq' }];
    globalThis.__mockProfileData = { preferred_model: 'groq:openai/gpt-oss-120b' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(json.byokProviders).toEqual(['groq']);
    expect(json.preferredModel).toBe('groq:openai/gpt-oss-120b');
    // Ensure groq models are present despite being userSelectable: false normally
    expect(json.data.some((m: any) => m.name.startsWith('groq:'))).toBe(true);
    // Ensure NO google models are present
    expect(json.data.every((m: any) => m.name.startsWith('groq:'))).toBe(true);
  });

  it('Both-key BYOK: byokProviders=[google, groq], sees both providers', async () => {
    globalThis.__mockKeysData = [{ provider: 'google' }, { provider: 'groq' }];
    globalThis.__mockProfileData = { preferred_model: 'groq:openai/gpt-oss-20b' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(json.byokProviders).toContain('google');
    expect(json.byokProviders).toContain('groq');
    expect(json.data.some((m: any) => m.name.startsWith('groq:'))).toBe(true);
    expect(json.data.some((m: any) => m.name.includes('gemini'))).toBe(true);
  });

  it('Stray provider row is ignored', async () => {
    globalThis.__mockKeysData = [{ provider: 'google' }, { provider: 'stray_provider' }];
    globalThis.__mockProfileData = { preferred_model: 'gemini-3.5-flash' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(json.byokProviders).toEqual(['google']);
    expect(json.data.every((m: any) => !m.name.startsWith('groq:'))).toBe(true);
  });

  it('Fallback preferredModel when stored model is not allowed', async () => {
    // User has only google key, but their stored preferred_model is groq
    globalThis.__mockKeysData = [{ provider: 'google' }];
    globalThis.__mockProfileData = { preferred_model: 'groq:openai/gpt-oss-120b' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(json.byokProviders).toEqual(['google']);
    // Should fallback to the first allowed model (which will be a google model)
    expect(json.preferredModel).not.toBe('groq:openai/gpt-oss-120b');
    expect(json.preferredModel).toBe(json.data[0].name);
  });

  it('user_api_keys returns { data: null, error } -> 200 with byokProviders []', async () => {
    globalThis.__mockKeysResponse = { data: null, error: { message: 'x' } };
    globalThis.__mockProfileData = { preferred_model: 'gemini-3-flash-preview' };

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.byokProviders).toEqual([]);
  });

  it('One query rejects -> 500 with { error: Failed to fetch models status. }', async () => {
    globalThis.__mockUsagePromise = Promise.reject(new Error('DB connection failed'));

    const res = await GET() as NextResponse;
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json).toEqual({ error: 'Failed to fetch models status.' });
  });

  it('Parallelism: all three from() calls occur before the first deferred is resolved', async () => {
    const createDeferred = <T,>() => {
      let resolve!: (value: T) => void;
      let reject!: (reason?: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    };

    const profileDeferred = createDeferred<{ data: unknown; error: unknown }>();
    const usageDeferred = createDeferred<{ data: unknown; error: unknown }>();
    const keysDeferred = createDeferred<{ data: unknown; error: unknown }>();

    const fromCalls: string[] = [];
    globalThis.__mockFromOrder = fromCalls;
    globalThis.__mockProfilePromise = profileDeferred.promise;
    globalThis.__mockUsagePromise = usageDeferred.promise;
    globalThis.__mockKeysPromise = keysDeferred.promise;

    const responsePromise = GET() as Promise<NextResponse>;

    await new Promise((r) => setTimeout(r, 0));

    expect(fromCalls).toEqual(['profiles', 'ai_model_usage', 'user_api_keys']);

    profileDeferred.resolve({ data: { preferred_model: 'gemini-3-flash-preview' }, error: null });
    usageDeferred.resolve({ data: [], error: null });
    keysDeferred.resolve({ data: [], error: null });

    const res = await responsePromise;
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.preferredModel).toBe('gemini-3-flash-preview');
  });
});
