import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as run } from '../app/api/extract/route';
import { POST as standaloneMatch } from '../app/api/match/route';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  profile: vi.fn(),
  keys: vi.fn(),
  usage: vi.fn(),
  rpc: vi.fn(),
  generate: vi.fn(),
  serviceClient: vi.fn(),
  block: vi.fn(),
  exhaustion: vi.fn(),
  alert: vi.fn(),
}));

vi.mock('../lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: mocks.auth },
    from: (table: string) => ({
      select: () => ({
        eq: () => table === 'profiles' ? { maybeSingle: mocks.profile } : mocks.keys(),
      }),
    }),
  }),
}));

vi.mock('../lib/supabase/serviceClient', () => ({
  createServiceClient: () => {
    mocks.serviceClient();
    return {
      from: () => ({ select: () => ({ eq: mocks.usage }) }),
      rpc: (name: string, params: unknown) => {
        const response = mocks.rpc(name, params);
        return Object.assign(response, { abortSignal: () => response });
      },
    };
  },
}));

vi.mock('../lib/ai/provider', () => ({ getProvider: () => ({ generateStructured: mocks.generate }) }));
vi.mock('../lib/utils/encryption', () => ({ decrypt: () => 'synthetic-user-key' }));
vi.mock('../lib/ai/alerting', () => ({
  checkAndRecordExhaustion: mocks.exhaustion,
  sendOperatorAlert: mocks.alert,
}));

const requestId = 'b80083d2-15b9-42a2-ab52-80ab5aea991d';
const userId = 'b80083d2-15b9-42a2-ab52-80ab5aea991e';
const resumeText = 'Synthetic candidate with several years of experience with test automation and data analysis.';
const admission = (outcome: string, remaining?: number) => ({ data: { outcome, remaining }, error: null });
const validatedExtraction = { role: 'Test Engineer', extraction_confidence: { role: 'high' } };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

function request(overrides: Record<string, unknown> = {}) {
  return new Request('http://localhost/api/extract', {
    method: 'POST',
    body: JSON.stringify({
      requestId,
      jobDescription: 'Synthetic full-time test engineering job with experience in automation and quality assurance.',
      ...overrides,
    }),
  });
}

describe('AI run admission and orchestration', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('GEMINI_API_KEY', 'synthetic-shared-key');
    vi.stubEnv('GROQ_API_KEY', 'synthetic-groq-key');
    vi.stubEnv('UPPEND_AI_RUNS_PAUSED', '');
    mocks.auth.mockResolvedValue({ data: { user: { id: userId } }, error: null });
    mocks.profile.mockResolvedValue({ data: { preferred_provider: null, preferred_model: null }, error: null });
    mocks.keys.mockResolvedValue({ data: [], error: null });
    mocks.usage.mockResolvedValue({ data: [], error: null });
    mocks.generate.mockResolvedValue(validatedExtraction);
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === 'admit_free_ai_run') return admission('admitted', 4);
      if (name === 'block_model') return { data: mocks.block(), error: null };
      return { data: true, error: null };
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('rejects unauthenticated and stale clients without reading keys or spending credits', async () => {
    mocks.auth.mockResolvedValueOnce({ data: { user: null }, error: null });
    expect((await run(request())).status).toBe(401);
    const stale = await run(request({ requestId: undefined }));
    expect(stale.status).toBe(400);
    expect(await stale.json()).toMatchObject({ error: 'AI_RUN_ID_REQUIRED' });
    expect(mocks.keys).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it('pauses shared and BYOK execution and retires standalone matching', async () => {
    vi.stubEnv('UPPEND_AI_RUNS_PAUSED', '1');
    expect((await run(request({ resumeText }))).status).toBe(503);
    expect((await standaloneMatch()).status).toBe(410);
    expect(mocks.keys).not.toHaveBeenCalled();
    expect(mocks.generate).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('waits for a single debit before starting both provider operations in parallel', async () => {
    const paid = deferred<ReturnType<typeof admission>>();
    const generated = deferred<typeof validatedExtraction>();
    mocks.rpc.mockReturnValueOnce(paid.promise);
    mocks.generate.mockReturnValue(generated.promise);

    const result = run(request({ resumeText }));
    await vi.waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith('admit_free_ai_run', {
      p_user_id: userId, p_request_id: requestId, p_provider_available: true,
    }));
    expect(mocks.generate).not.toHaveBeenCalled();
    paid.resolve(admission('admitted', 0));
    await vi.waitFor(() => expect(mocks.generate).toHaveBeenCalledTimes(2));
    generated.resolve(validatedExtraction);

    const response = await result;
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: validatedExtraction,
      match: { ok: true, status: 200 },
      credit: { consumed: true, remaining: 0 },
    });
    expect(mocks.rpc.mock.calls.map(([name]) => name))
      .toEqual(['admit_free_ai_run', 'increment_model_usage', 'increment_model_usage']);
  });

  it('keeps successful extraction if optional input is invalid', async () => {
    const response = await run(request({ resumeText: 'tiny' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: validatedExtraction,
      match: { status: 422, ok: false },
      credit: { consumed: true, remaining: 4 },
    });
    expect(mocks.generate).toHaveBeenCalledTimes(1);
  });

  it('holds the credit on low confidence and a terminal provider failure', async () => {
    mocks.generate.mockResolvedValueOnce({ extraction_confidence: { role: 'low' } });
    const lowConfidence = await run(request());
    expect(lowConfidence.status).toBe(422);
    expect(await lowConfidence.json()).toMatchObject({ credit: { consumed: true, remaining: 4 } });

    mocks.generate.mockRejectedValueOnce({ status: 400, message: 'Bad execution payload' });
    const failure = await run(request());
    expect(failure.status).toBe(422);
    expect(await failure.json()).toMatchObject({ credit: { consumed: true, remaining: 4 } });
    expect(mocks.rpc.mock.calls.map(([name]) => name))
      .toEqual(['admit_free_ai_run', 'increment_model_usage', 'admit_free_ai_run']);
  });

  it('returns a duplicate at zero balance even during a shared model outage', async () => {
    mocks.usage.mockResolvedValue({ data: null, error: { message: 'Synthetic DB failure' } });
    mocks.rpc.mockResolvedValueOnce(admission('duplicate', 0));
    const response = await run(request({ resumeText }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: 'AI_RUN_ALREADY_ADMITTED', credit: { consumed: true, remaining: 0 },
    });
    expect(mocks.rpc).toHaveBeenCalledWith('admit_free_ai_run', expect.objectContaining({ p_provider_available: false }));
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it.each([
    ['exhausted', 403, 'FREE_LIMIT_EXHAUSTED'],
    ['missing_profile', 409, 'AI_PROFILE_REQUIRED'],
  ])('returns %s without sending either provider request', async (outcome, status, error) => {
    mocks.rpc.mockResolvedValueOnce(admission(outcome, 0));
    const response = await run(request({ resumeText }));
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ error });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it.each(['profile', 'keys'] as const)('stops on a %s lookup failure', async lookup => {
    mocks[lookup].mockResolvedValueOnce({ data: null, error: { message: 'Synthetic read failure' } });
    expect((await run(request())).status).toBe(500);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it('marks an unconfirmed debit and does no provider work', async () => {
    mocks.rpc.mockRejectedValueOnce(new Error('Synthetic connection loss'));
    const response = await run(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ admission: { requestId, state: 'unknown' } });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it('fails shared selection closed when the usage read fails', async () => {
    mocks.usage.mockResolvedValue({ data: null, error: { message: 'Synthetic usage read failure' } });
    mocks.rpc.mockResolvedValueOnce(admission('unavailable', 5));
    const response = await run(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ credit: { consumed: false, remaining: 5 } });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it('selects only configured eligible models and keeps valid results on counter failures', async () => {
    mocks.rpc.mockResolvedValueOnce(admission('admitted', 4));
    mocks.rpc.mockRejectedValueOnce(new Error('Synthetic increment failure'));
    const response = await run(request({ model: 'unknown-synthetic-model' }));
    expect(response.status).toBe(200);
    expect(mocks.generate).toHaveBeenCalledTimes(1);
    expect(mocks.generate).toHaveBeenCalledWith(
      expect.any(String), expect.anything(), expect.anything(), 'gemini-3.5-flash', expect.any(String), expect.anything()
    );
    expect(mocks.rpc.mock.calls).toContainEqual(['increment_model_usage', { p_model_name: 'gemini-3.5-flash' }]);
  });

  it('runs BYOK extraction and matching with no shared service client or alert use', async () => {
    mocks.keys.mockResolvedValue({ data: [{ provider: 'google', encrypted_key: 'synthetic' }], error: null });
    const response = await run(request({ resumeText }));
    expect(response.status).toBe(200);
    expect(await response.json()).not.toHaveProperty('credit');
    expect(mocks.generate).toHaveBeenCalledTimes(2);
    expect(mocks.serviceClient).not.toHaveBeenCalled();
    expect(mocks.exhaustion).not.toHaveBeenCalled();
    expect(mocks.alert).not.toHaveBeenCalled();
  });

  it('stops fallback at the whole-run deadline and keeps the completed extraction and charge', async () => {
    vi.useFakeTimers();
    const stalled = deferred<never>();
    mocks.generate.mockImplementation((instruction: string, _schema, _modelSchema, _model, _content, signal: AbortSignal) => {
      if (!instruction.includes('matching candidates')) return Promise.resolve(validatedExtraction);
      signal.addEventListener('abort', () => stalled.reject(signal.reason), { once: true });
      return stalled.promise;
    });

    const result = run(request({ resumeText }));
    await vi.advanceTimersByTimeAsync(255_000);
    const response = await result;
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: validatedExtraction,
      match: { status: 504, ok: false },
      credit: { consumed: true, remaining: 4 },
    });
    expect(mocks.generate).toHaveBeenCalledTimes(2);
    expect(mocks.block).not.toHaveBeenCalled();
  });
});
