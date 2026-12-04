import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET, POST } from '../app/api/reengagement/route';
import { createClient } from '../lib/supabase/server';

vi.mock('../lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

const VALID_UUID = '123e4567-e89b-12d3-a456-426614174000';
const UPPER_UUID = '123E4567-E89B-12D3-A456-426614174000';

type MockSupabase = {
  rpc: ReturnType<typeof vi.fn>;
};

function makePostRequest(fields?: Record<string, string>): Request {
  if (!fields) {
    return new Request('http://localhost/api/reengagement', { method: 'POST' });
  }
  const params = new URLSearchParams(fields);
  return new Request('http://localhost/api/reengagement', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
}

function assertSecurityHeaders(res: Response) {
  expect(res.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
  expect(res.headers.get('Cache-Control')).toBe('no-store');
  expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  expect(res.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'none'");
}

describe('Re-engagement Route', () => {
  let mockRpc: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRpc = vi.fn().mockResolvedValue({ data: 'success', error: null });
    const mockClient: MockSupabase = { rpc: mockRpc };
    vi.mocked(createClient).mockResolvedValue(
      mockClient as unknown as Awaited<ReturnType<typeof createClient>>
    );
  });

  describe('GET', () => {
    it.each([
      { action: 'found_job', buttonText: 'Pause my reminders' },
      { action: 'snooze', buttonText: 'Snooze for 30 days' },
      { action: 'still_looking', buttonText: "I'm still looking" },
    ])(
      'returns 200 confirm page for valid $action without calling createClient or rpc',
      async ({ action, buttonText }) => {
        const req = new Request(
          `http://localhost/api/reengagement?token=${VALID_UUID}&action=${action}`
        );
        const res = await GET(req);
        const body = await res.text();

        expect(res.status).toBe(200);
        assertSecurityHeaders(res);
        expect(createClient).not.toHaveBeenCalled();
        expect(mockRpc).not.toHaveBeenCalled();
        expect(body).toContain('method="POST"');
        expect(body).toContain(buttonText);
      }
    );

    it('returns 400 and does not call rpc when token is missing', async () => {
      const req = new Request('http://localhost/api/reengagement?action=snooze');
      const res = await GET(req);

      expect(res.status).toBe(400);
      assertSecurityHeaders(res);
      expect(createClient).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it('returns 400 and does not call rpc when token is not a UUID', async () => {
      const req = new Request(
        'http://localhost/api/reengagement?token=not-a-uuid&action=snooze'
      );
      const res = await GET(req);

      expect(res.status).toBe(400);
      expect(createClient).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it('returns 400 and does not call rpc for bad action with valid UUID', async () => {
      const req = new Request(
        `http://localhost/api/reengagement?token=${VALID_UUID}&action=unknown_action`
      );
      const res = await GET(req);

      expect(res.status).toBe(400);
      expect(createClient).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it('returns 400 and does not reflect <script> in action', async () => {
      const req = new Request(
        `http://localhost/api/reengagement?token=${VALID_UUID}&action=${encodeURIComponent('<script>alert(1)</script>')}`
      );
      const res = await GET(req);
      const body = await res.text();

      expect(res.status).toBe(400);
      expect(body).not.toContain('<script');
      expect(createClient).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
    });
  });

  describe('POST', () => {
    it.each([
      { action: 'found_job', messagePrefix: 'Congratulations on finding a job!' },
      {
        action: 'snooze',
        messagePrefix: "Your reminders have been snoozed for 30 days. We'll check back in later!",
      },
      {
        action: 'still_looking',
        messagePrefix: 'Thanks for letting us know. Keep up the momentum!',
      },
    ])(
      'calls rpc once with { p_token, p_action } and returns 200 for $action',
      async ({ action, messagePrefix }) => {
        const res = await POST(makePostRequest({ token: VALID_UUID, action }));
        const body = await res.text();

        expect(res.status).toBe(200);
        assertSecurityHeaders(res);
        expect(mockRpc).toHaveBeenCalledTimes(1);
        expect(mockRpc).toHaveBeenCalledWith('redeem_reengagement_token', {
          p_token: VALID_UUID,
          p_action: action,
        });
        expect(body).toContain(messagePrefix);
      }
    );

    it('lowercases uppercase UUID before passing p_token to rpc', async () => {
      const res = await POST(makePostRequest({ token: UPPER_UUID, action: 'snooze' }));

      expect(res.status).toBe(200);
      expect(mockRpc).toHaveBeenCalledWith('redeem_reengagement_token', {
        p_token: VALID_UUID,
        p_action: 'snooze',
      });
    });

    it('returns 400 when rpc returns already_used', async () => {
      mockRpc.mockResolvedValueOnce({ data: 'already_used', error: null });
      const res = await POST(makePostRequest({ token: VALID_UUID, action: 'snooze' }));
      const body = await res.text();

      expect(res.status).toBe(400);
      assertSecurityHeaders(res);
      expect(body).toContain('This link has already been used.');
    });

    it('returns 400 when rpc returns expired', async () => {
      mockRpc.mockResolvedValueOnce({ data: 'expired', error: null });
      const res = await POST(makePostRequest({ token: VALID_UUID, action: 'snooze' }));
      const body = await res.text();

      expect(res.status).toBe(400);
      expect(body).toContain('This link has expired or is invalid.');
    });

    it('returns 400 when rpc returns an unknown result', async () => {
      mockRpc.mockResolvedValueOnce({ data: 'unexpected', error: null });
      const res = await POST(makePostRequest({ token: VALID_UUID, action: 'snooze' }));
      const body = await res.text();

      expect(res.status).toBe(400);
      expect(body).toContain('An unknown error occurred.');
    });

    it('returns 500 when rpc returns an error', async () => {
      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'db error' } });
      const res = await POST(makePostRequest({ token: VALID_UUID, action: 'snooze' }));

      expect(res.status).toBe(500);
      assertSecurityHeaders(res);
    });

    it('returns 500 when createClient rejects', async () => {
      vi.mocked(createClient).mockRejectedValueOnce(new Error('connection failed'));
      const res = await POST(makePostRequest({ token: VALID_UUID, action: 'snooze' }));

      expect(res.status).toBe(500);
      assertSecurityHeaders(res);
    });

    it('returns 400 and does not call rpc for non-UUID token, bad action, or empty body', async () => {
      const nonUuid = await POST(makePostRequest({ token: 'bad', action: 'snooze' }));
      expect(nonUuid.status).toBe(400);

      const badAction = await POST(makePostRequest({ token: VALID_UUID, action: 'evil' }));
      expect(badAction.status).toBe(400);

      const emptyBody = await POST(makePostRequest());
      expect(emptyBody.status).toBe(400);

      expect(mockRpc).not.toHaveBeenCalled();
    });
  });
});
