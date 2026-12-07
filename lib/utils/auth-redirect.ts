export const CALLBACK_DEFAULT_PATH = '/migrate';

export type CallbackIntent = 'login' | 'signup';

// The app never sends a `next` query parameter; `next` is intentionally ignored (issue #52).
export function parseCallbackIntent(
  intentParam: string | null | undefined
): CallbackIntent | null {
  if (intentParam === 'login' || intentParam === 'signup') {
    return intentParam;
  }
  return null;
}

export function resolveCallbackPath(
  intentParam: string | null | undefined
): string {
  const intent = parseCallbackIntent(intentParam);
  if (intent) {
    return `${CALLBACK_DEFAULT_PATH}?intent=${intent}`;
  }
  return CALLBACK_DEFAULT_PATH;
}
