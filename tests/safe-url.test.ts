import { describe, it, expect } from 'vitest';
import { safeExternalUrl } from '../lib/utils/safe-url';

describe('safeExternalUrl', () => {
  it('accepts valid http and https URLs', () => {
    expect(safeExternalUrl('https://example.com/jobs/1')).toBe('https://example.com/jobs/1');
    expect(safeExternalUrl('http://example.com/jobs')).toBe('http://example.com/jobs');
  });

  it('prefixes https:// when no scheme is present', () => {
    expect(safeExternalUrl('example.com/careers')).toBe('https://example.com/careers');
  });

  it('rejects dangerous schemes', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(safeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(safeExternalUrl('file:///etc/passwd')).toBeNull();
  });

  it('rejects empty, non-string, protocol-relative, oversize, and malformed values', () => {
    expect(safeExternalUrl('')).toBeNull();
    expect(safeExternalUrl('   ')).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
    expect(safeExternalUrl(undefined)).toBeNull();
    expect(safeExternalUrl(123)).toBeNull();
    expect(safeExternalUrl('//evil.com')).toBeNull();
    expect(safeExternalUrl(`https://example.com/${'a'.repeat(2000)}`)).toBeNull();
    expect(safeExternalUrl('http://[invalid')).toBeNull();
  });
});
