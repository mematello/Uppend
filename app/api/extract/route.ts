import { NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';
import { createServiceClient } from '../../../lib/supabase/serviceClient';
import { buildExhaustionResponse, resolveByokState } from '../../../lib/ai/byok';
import { getAvailableModel, AllModelsExhaustedError } from '../../../lib/ai/models';
import { checkAndRecordExhaustion } from '../../../lib/ai/alerting';
import { getProvider } from '../../../lib/ai/provider';
import { screenInput, screenResumeText } from '../../../lib/ai/guard';
import { extractJob } from '../../../lib/ai/extract-job';
import { matchJob } from '../../../lib/ai/match-job';

export const maxDuration = 300;
const RUN_BUDGET_MS = 255_000;
const RUN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), RUN_BUDGET_MS);
  const { signal } = deadline;
  let credit: { remaining: number; consumed: boolean } | undefined;
  let requestId: string | undefined;
  let admissionState: 'resolved' | 'not_attempted' | 'byok' | 'unknown' = 'not_attempted';
  const reply = (data: Record<string, unknown>, status: number) => NextResponse.json({
    ...data,
    ...(requestId && { admission: { requestId, state: admissionState } }),
    ...(credit && { credit }),
  }, { status });
  // Race I/O as well as generation. The signal also cancels provider calls
  // and prevents starting another fallback after the route budget expires.
  const expired = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
  const withinBudget = <T,>(work: PromiseLike<T>) => Promise.race([work, expired]);

  try {
    const supabase = await withinBudget(createClient());
    const { data: { user }, error: authError } = await withinBudget(supabase.auth.getUser());
    if (!user || authError) {
      return NextResponse.json(
        { error: 'Unauthorized. Please authenticate to use this API.' },
        { status: 401 }
      );
    }
    const body = await withinBudget(req.json().catch(() => null));
    const { jobDescription, resumeText, model, requestId: incomingId } = body ?? {};
    if (typeof incomingId !== 'string' || !RUN_ID.test(incomingId)) {
      return NextResponse.json(
        { error: 'AI_RUN_ID_REQUIRED', message: 'Reload this page before starting an AI run.' },
        { status: 400 }
      );
    }
    requestId = incomingId;
    if (process.env.UPPEND_AI_RUNS_PAUSED === '1') {
      return reply({ error: 'AI_RUNS_PAUSED', message: 'AI runs are temporarily paused.' }, 503);
    }
    if (typeof jobDescription !== 'string' || !jobDescription) {
      return reply({ error: 'jobDescription is required and must be a string.', partialData: null }, 400);
    }

    const screenResult = screenInput(jobDescription);
    if (!screenResult.pass) {
      return reply({ error: screenResult.reason || "Doesn't look like a valid job description." }, 422);
    }
    const requestedModel = typeof model === 'string' ? model : undefined;
    const byokState = await withinBudget(resolveByokState(supabase, user.id));
    let firstModel: Awaited<ReturnType<typeof getAvailableModel>> | undefined;

    if (!byokState.hasCustomKey) {
      let preflightError: unknown;
      try {
        if (!process.env.GEMINI_API_KEY) throw new Error('Shared AI configuration is missing');
        getProvider('google', process.env.GEMINI_API_KEY);
        firstModel = await withinBudget(getAvailableModel(byokState.preferredModel, [], requestedModel));
      } catch (error) {
        signal.throwIfAborted();
        preflightError = error;
      }

      // Check duplicate and balance even when shared models are unavailable.
      // Only a successful preflight permits the RPC to spend a credit.
      signal.throwIfAborted();
      admissionState = 'unknown';
      const { data: admission, error } = await withinBudget(createServiceClient().rpc('admit_free_ai_run', {
        p_user_id: user.id,
        p_request_id: requestId,
        p_provider_available: Boolean(firstModel),
      }));
      if (error || !admission) throw error ?? new Error('Missing AI admission response');

      if (admission.outcome === 'missing_profile') {
        admissionState = 'not_attempted';
        return reply({ error: 'AI_PROFILE_REQUIRED', message: 'Complete onboarding before using free AI credits.' }, 409);
      }
      if (typeof admission.remaining !== 'number') throw new Error('Invalid AI admission balance');

      switch (admission.outcome) {
        case 'duplicate':
          admissionState = 'resolved';
          credit = { consumed: true, remaining: admission.remaining };
          return reply({
            error: 'AI_RUN_ALREADY_ADMITTED',
            message: 'This run already used one credit. Its result cannot be recovered by retrying.',
          }, 409);
        case 'exhausted':
          admissionState = 'resolved';
          credit = { consumed: false, remaining: admission.remaining };
          return reply({ error: 'FREE_LIMIT_EXHAUSTED' }, 403);
        case 'unavailable': {
          admissionState = 'not_attempted';
          credit = { consumed: false, remaining: admission.remaining };
          if (preflightError instanceof AllModelsExhaustedError) {
            await withinBudget(checkAndRecordExhaustion());
            const response = buildExhaustionResponse(false, null, {}, preflightError.retryAfterSeconds || 60);
            return reply(await response.json(), response.status);
          }
          console.error('[Extract API] Shared model preflight failed:', preflightError);
          return reply({ error: 'Shared AI is temporarily unavailable.', partialData: null }, 503);
        }
        case 'admitted':
          credit = { consumed: true, remaining: admission.remaining };
          admissionState = 'resolved';
          break;
        default:
          throw new Error('Invalid AI admission outcome');
      }
    } else {
      admissionState = 'byok';
    }

    const worker = async (work: Promise<NextResponse>, failureMessage: string) => {
      try {
        const response = await withinBudget(work);
        return { status: response.status, ok: response.ok, data: await response.json() };
      } catch (error) {
        if (signal.aborted) {
          return { status: 504, ok: false, data: { error: 'The AI run reached its time limit.' } };
        }
        console.error('[Extract API] AI operation failed:', error);
        return { status: 500, ok: false, data: { error: failureMessage } };
      }
    };

    signal.throwIfAborted();
    const extraction = worker(
      extractJob(jobDescription, user.id, requestedModel, byokState, signal, firstModel),
      'An unexpected server error occurred.'
    );

    const hasResume = resumeText !== undefined && resumeText !== null
      && (typeof resumeText !== 'string' || resumeText.trim().length > 0);
    let matching: Promise<Awaited<ReturnType<typeof worker>>> | undefined;
    if (hasResume) {
      const screen = typeof resumeText === 'string'
        ? screenResumeText(resumeText)
        : { pass: false, reason: 'Resume text must be a string.' };
      matching = screen.pass
        ? worker(matchJob(jobDescription, resumeText, user.id, requestedModel, byokState, signal), 'Failed to analyze match.')
        : Promise.resolve({ ok: false, status: 422, data: { error: screen.reason } });
    }

    const [result, match] = await Promise.all([extraction, matching]);
    return reply({ ...result.data, ...(match && { match }) }, result.status);
  } catch (error) {
    if (!signal.aborted) console.error('[Extract API] Run failed:', error);
    return reply({
      error: signal.aborted ? 'The AI run reached its time limit.' : 'An unexpected server error occurred.',
      partialData: null,
    }, signal.aborted ? 504 : 500);
  } finally {
    clearTimeout(timer);
  }
}
