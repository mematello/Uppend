import { describe, it, expect } from 'vitest';
import {
  CALLBACK_DEFAULT_PATH,
  parseCallbackIntent,
  resolveCallbackPath,
} from '../lib/utils/auth-redirect';

const ALLOWED_CALLBACK_PATHS = new Set([
  CALLBACK_DEFAULT_PATH,
  '/migrate?intent=login',
  '/migrate?intent=signup',
]);

describe('auth-redirect helper', () => {
  it('parses exact login and signup intents', () => {
    expect(parseCallbackIntent('login')).toBe('login');
    expect(parseCallbackIntent('signup')).toBe('signup');
    expect(resolveCallbackPath('login')).toBe('/migrate?intent=login');
    expect(resolveCallbackPath('signup')).toBe('/migrate?intent=signup');
  });

  const invalidCases: Array<[string, string | null | undefined]> = [
    ['null', null],
    ['undefined', undefined],
    ['empty string', ''],
    ['leading space', ' login'],
    ['trailing space', 'login '],
    ['uppercase LOGIN', 'LOGIN'],
    ['mixed-case Signup', 'Signup'],
    ['ampersand injection', 'signup&x=1'],
    ['fragment injection', 'signup#frag'],
    ['percent-encoded ampersand', 'signup%26x=1'],
    ['backslash host', '/\\evil.com'],
    ['at-sign host', '@evil.com'],
    ['5000-character string', 'a'.repeat(5000)],
  ];

  it.each(invalidCases)(
    'rejects %s and falls back to /migrate',
    (_label, input) => {
      expect(parseCallbackIntent(input)).toBeNull();
      expect(resolveCallbackPath(input)).toBe('/migrate');
    }
  );

  it('never returns anything except the three allowed paths across all cases', () => {
    const allInputs: Array<string | null | undefined> = [
      'login',
      'signup',
      ...invalidCases.map(([, value]) => value),
    ];

    for (const input of allInputs) {
      const resolved = resolveCallbackPath(input);
      expect(ALLOWED_CALLBACK_PATHS.has(resolved)).toBe(true);
    }
  });
});
