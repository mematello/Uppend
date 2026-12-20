export const STATUS_CHIP: Record<string, string> = {
  draft: 'chip-draft',
  applied: 'chip-applied',
  screening: 'chip-screening',
  interview: 'chip-interview',
  offer: 'chip-offer',
  rejected: 'chip-rejected',
  withdrawn: 'chip-withdrawn',
  ghosted: 'chip-ghosted',
};

/**
 * Formats an untrusted status value into a display label.
 */
export function statusLabel(status: unknown): string {
  const text = String(status ?? '').trim();
  if (!text) return 'Unknown';
  return text.charAt(0).toUpperCase() + text.slice(1);
}
