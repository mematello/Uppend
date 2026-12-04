import { NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_ACTIONS = ['found_job', 'still_looking', 'snooze'] as const;
type AllowedAction = (typeof ALLOWED_ACTIONS)[number];

const CONFIRM_COPY: Record<AllowedAction, { message: string; buttonText: string }> = {
  found_job: {
    message: 'Pause job-search reminders because you found a job?',
    buttonText: 'Pause my reminders',
  },
  snooze: {
    message: 'Snooze job-search reminders for 30 days?',
    buttonText: 'Snooze for 30 days',
  },
  still_looking: {
    message: "Let us know you're still looking?",
    buttonText: "I'm still looking",
  },
};

function isAllowedAction(value: string): value is AllowedAction {
  return (ALLOWED_ACTIONS as readonly string[]).includes(value);
}

function htmlResponse(html: string, status: number): NextResponse {
  return new NextResponse(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex',
      'Content-Security-Policy': "frame-ancestors 'none'",
    },
  });
}

type ParseResult =
  | { ok: true; token: string; action: AllowedAction }
  | { ok: false; response: NextResponse };

function parseParams(rawToken: string | null, rawAction: string | null): ParseResult {
  if (!rawToken || !rawAction) {
    return {
      ok: false,
      response: htmlResponse(
        generateHtml('Invalid Request', 'Missing token or action parameter.'),
        400
      ),
    };
  }

  if (!UUID_PATTERN.test(rawToken) || !isAllowedAction(rawAction)) {
    return {
      ok: false,
      response: htmlResponse(
        generateHtml('Expired', 'This link has expired or is invalid.'),
        400
      ),
    };
  }

  return {
    ok: true,
    token: rawToken.toLowerCase(),
    action: rawAction,
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = parseParams(searchParams.get('token'), searchParams.get('action'));
    if (!parsed.ok) {
      return parsed.response;
    }

    const copy = CONFIRM_COPY[parsed.action];
    const formHtml = `
      <form method="POST" action="/api/reengagement">
        <input type="hidden" name="token" value="${parsed.token}" />
        <input type="hidden" name="action" value="${parsed.action}" />
        <button type="submit">${copy.buttonText}</button>
      </form>
    `;

    return htmlResponse(generateHtml('Confirm', copy.message, formHtml), 200);
  } catch (error: unknown) {
    console.error('Re-engagement GET exception:', error);
    return htmlResponse(
      generateHtml('Server Error', 'An unexpected error occurred.'),
      500
    );
  }
}

export async function POST(req: Request) {
  try {
    let rawToken: string | null = null;
    let rawAction: string | null = null;
    try {
      const formData = await req.formData();
      const tokenEntry = formData.get('token');
      const actionEntry = formData.get('action');
      rawToken = typeof tokenEntry === 'string' ? tokenEntry : null;
      rawAction = typeof actionEntry === 'string' ? actionEntry : null;
    } catch {
      rawToken = null;
      rawAction = null;
    }

    const parsed = parseParams(rawToken, rawAction);
    if (!parsed.ok) {
      return parsed.response;
    }

    const { token, action } = parsed;

    // Standard server client (NOT service_role)
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('redeem_reengagement_token', {
      p_token: token,
      p_action: action
    });

    if (error) {
      console.error('Error redeeming re-engagement token:', error);
      return htmlResponse(
        generateHtml('Server Error', 'An unexpected error occurred. Please try again later.'),
        500
      );
    }

    if (result === 'success') {
      let message = 'Your preference has been recorded. Good luck with your job search!';
      if (action === 'found_job') {
        message = 'Congratulations on finding a job! 🎉 Your reminders have been paused.';
      } else if (action === 'snooze') {
        message = 'Your reminders have been snoozed for 30 days. We\'ll check back in later!';
      } else if (action === 'still_looking') {
        message = 'Thanks for letting us know. Keep up the momentum!';
      }

      return htmlResponse(generateHtml('Success!', message), 200);
    } else if (result === 'already_used') {
      return htmlResponse(
        generateHtml('Already Used', 'This link has already been used.'),
        400
      );
    } else if (result === 'expired') {
      return htmlResponse(
        generateHtml('Expired', 'This link has expired or is invalid.'),
        400
      );
    }

    return htmlResponse(
      generateHtml('Error', 'An unknown error occurred.'),
      400
    );

  } catch (error: unknown) {
    console.error('Re-engagement route exception:', error);
    return htmlResponse(
      generateHtml('Server Error', 'An unexpected error occurred.'),
      500
    );
  }
}

function generateHtml(title: string, message: string, actionBlock = '<a href="/">Go to Uppend</a>') {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Uppend</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #f9fafb;
          color: #111827;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
        }
        .container {
          background-color: #ffffff;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
          max-width: 400px;
          text-align: center;
        }
        h1 {
          margin-top: 0;
          font-size: 24px;
        }
        p {
          color: #4b5563;
          font-size: 16px;
          line-height: 1.5;
          margin-bottom: 24px;
        }
        a {
          display: inline-block;
          background-color: #111827;
          color: #ffffff;
          font-weight: 600;
          text-decoration: none;
          padding: 12px 24px;
          border-radius: 6px;
          transition: background-color 0.2s;
        }
        a:hover {
          background-color: #374151;
        }
        button {
          display: inline-block;
          background-color: #111827;
          color: #ffffff;
          font-weight: 600;
          font-size: 16px;
          border: none;
          cursor: pointer;
          padding: 12px 24px;
          border-radius: 6px;
          transition: background-color 0.2s;
        }
        button:hover {
          background-color: #374151;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>${title}</h1>
        <p>${message}</p>
        ${actionBlock}
      </div>
    </body>
    </html>
  `;
}
