import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiRunRetry, postAiRun } from '../lib/ai/client-run';

const mockFetch = vi.fn<typeof fetch>();
const randomUUID = vi.fn();
const input = { jobDescription: 'Synthetic job description', model: 'gemini-3.5-flash', resumeText: 'Synthetic resume' };

describe('client AI run requests', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    randomUUID.mockReset().mockReturnValueOnce('first-id').mockReturnValueOnce('next-id');
    vi.stubGlobal('fetch', mockFetch);
    vi.stubGlobal('crypto', { randomUUID });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('sends one combined request and retains the ID after a lost response', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Synthetic network failure'));
    const failed = await postAiRun(input, null);
    expect(failed.pending?.id).toBe('first-id');
    mockFetch.mockResolvedValueOnce(Response.json({
      error: 'AI_RUN_ALREADY_ADMITTED', credit: { consumed: true, remaining: 0 },
      admission: { requestId: 'first-id', state: 'resolved' },
    }, { status: 409 }));

    const retried = await postAiRun(input, failed.pending);
    expect(retried.pending).toBeNull();
    expect(retried.data?.credit).toEqual({ consumed: true, remaining: 0 });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls).toEqual(Array(2).fill(['/api/extract', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, requestId: 'first-id' }),
    }]));
  });

  it('retains an unconfirmed admission ID and sends a new ID only for changed input or a new run', async () => {
    mockFetch.mockResolvedValueOnce(Response.json({ error: 'Admission failed', admission: { requestId: 'first-id', state: 'unknown' } }, { status: 500 }));
    const failed = await postAiRun(input, null);
    expect(failed.pending?.id).toBe('first-id');

    const revised = { ...input, resumeText: undefined };
    mockFetch.mockResolvedValueOnce(Response.json({
      error: 'Low confidence', credit: { consumed: true, remaining: 3 }, admission: { requestId: 'next-id', state: 'resolved' },
    }, { status: 422 }));
    const response = await postAiRun(revised, failed.pending);
    expect(response.pending).toBeNull();
    expect(response.data?.credit).toEqual({ consumed: true, remaining: 3 });
    expect(mockFetch).toHaveBeenLastCalledWith('/api/extract', expect.objectContaining({
      body: JSON.stringify({ jobDescription: input.jobDescription, model: input.model, requestId: 'next-id' }),
    }));
  });

  it.each([
    [502, { error: 'Bad Gateway' }],
    [504, { error: 'Gateway Timeout' }],
    [429, { error: 'Too Many Requests' }],
    [200, {}],
    [200, { admission: { requestId: 'first-id', state: 'resolved' }, credit: { consumed: true, remaining: 0 } }],
    [409, { error: 'Already admitted', admission: { requestId: 'different-id', state: 'resolved' }, credit: { consumed: true, remaining: 0 } }],
  ])('retains the request ID for an inconclusive JSON response with HTTP %s', async (status, body) => {
    mockFetch.mockResolvedValueOnce(Response.json(body, { status }));
    expect((await postAiRun(input, null)).pending?.id).toBe('first-id');
  });

  it('retains the pending submission and original input at zero balance until its admission is confirmed', async () => {
    mockFetch.mockResolvedValueOnce(Response.json({ error: 'Gateway Timeout' }, { status: 504 }));
    const missed = await postAiRun(input, null);
    // An unrelated balance refresh may already show zero. Retrying depends on
    // the pending job, and uses its original model and resume selection.
    const credit = { consumed: true, remaining: 0 };
    const retry = getAiRunRetry(missed.pending, input.jobDescription)!;
    mockFetch.mockResolvedValueOnce(Response.json({
      error: 'AI_RUNS_PAUSED',
      admission: { requestId: retry.id, state: 'not_attempted' },
    }, { status: 503 }));
    const paused = await postAiRun(retry.input, retry);
    expect(paused.pending).toEqual(retry);

    mockFetch.mockResolvedValueOnce(Response.json({
      error: 'AI_RUN_ALREADY_ADMITTED', credit,
      admission: { requestId: retry.id, state: 'resolved' },
    }, { status: 409 }));
    const confirmed = await postAiRun(retry.input, paused.pending);
    expect(confirmed.pending).toBeNull();
    expect(confirmed.data?.credit?.remaining).toBe(0);
    expect(mockFetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)))).toEqual(
      Array(3).fill({ ...input, requestId: 'first-id' })
    );
  });

  it('releases a fresh request when the route confirms it made no admission attempt', async () => {
    mockFetch.mockResolvedValueOnce(Response.json({
      error: 'Job description too short', admission: { requestId: 'first-id', state: 'not_attempted' },
    }, { status: 422 }));
    expect((await postAiRun(input, null)).pending).toBeNull();
  });

  it('allows a confirmed BYOK result without clearing a potentially paid shared retry', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Synthetic network failure'));
    const lost = await postAiRun(input, null);
    mockFetch.mockResolvedValueOnce(Response.json({
      data: { role: 'Synthetic role' }, model_used: 'gemini-3.5-flash',
      admission: { requestId: 'first-id', state: 'byok' },
    }));
    const returned = await postAiRun(input, lost.pending);
    expect(returned.confirmedByok).toBe(true);
    expect(returned.pending).toEqual(lost.pending);
  });
});
