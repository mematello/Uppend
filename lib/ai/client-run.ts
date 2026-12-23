interface AiRunInput {
  jobDescription: string;
  model: string;
  resumeText?: string | null;
}

export interface PendingAiRun {
  id: string;
  input: AiRunInput;
}

interface AiRunResponse {
  error?: string;
  message?: string;
  byok?: boolean;
  retryAfterSeconds?: number;
  model_used?: string;
  admission?: { requestId: string; state: 'resolved' | 'not_attempted' | 'byok' | 'unknown' };
  credit?: { consumed: boolean; remaining: number };
  data?: Record<string, unknown>;
  match?: { ok: boolean; status: number; data: Omit<AiRunResponse, 'match'> };
}

export function getAiRunRetry(pending: PendingAiRun | null, jobDescription: string) {
  return pending?.input.jobDescription === jobDescription ? pending : null;
}

export async function postAiRun(input: AiRunInput, previous: PendingAiRun | null) {
  const retry = previous !== null && JSON.stringify(previous.input) === JSON.stringify(input);
  const pending = retry ? previous : { id: crypto.randomUUID(), input };

  try {
    const response = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, requestId: pending.id }),
    });
    const data: AiRunResponse = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid AI run response');
    const validResult = response.ok
      ? data.data && typeof data.data === 'object' && !Array.isArray(data.data) && typeof data.model_used === 'string'
      : typeof data.error === 'string';
    const hasCredit = typeof data.credit?.consumed === 'boolean' && Number.isInteger(data.credit.remaining)
      && data.credit.remaining >= 0 && data.credit.remaining <= 5;
    const confirmedByok = Boolean(validResult && data.admission?.requestId === pending.id && data.admission.state === 'byok');
    // A retry that stops before the quota RPC cannot settle an earlier debit.
    const settled = validResult && data.admission?.requestId === pending.id && (
      (data.admission.state === 'resolved' && hasCredit && (!response.ok || data.credit?.consumed === true))
      || (!retry && ((data.admission.state === 'not_attempted' && !response.ok) || data.admission.state === 'byok'))
    );
    return { response, data, pending: settled ? null : pending, confirmedByok };
  } catch {
    return { response: null, data: null, pending, confirmedByok: false };
  }
}
