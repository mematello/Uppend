import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockSelect, mockEq, mockOrder, mockUnstableCache } = vi.hoisted(() => ({
  mockSelect: vi.fn(),
  mockEq: vi.fn(),
  mockOrder: vi.fn(),
  mockUnstableCache: vi.fn<
    (
      fn: () => Promise<unknown>,
      keyParts?: string[],
      options?: { tags?: string[]; revalidate?: number | false }
    ) => () => Promise<unknown>
  >((fn) => () => fn()),
}));

vi.mock('next/cache', () => ({
  unstable_cache: mockUnstableCache,
}));

vi.mock('../lib/supabase/serviceClient', () => ({
  createServiceClient: () => ({
    from: vi.fn(() => {
      const chain = {
        select: (cols: string) => {
          mockSelect(cols);
          return chain;
        },
        eq: (col: string, val: string) => {
          mockEq(col, val);
          return chain;
        },
        order: (col: string, opts: { ascending: boolean }) => {
          mockOrder(col, opts);
          return Promise.resolve({ data: [], error: null });
        },
      };
      return chain;
    }),
  }),
}));

import { getCachedApplications } from '../lib/cache/applications';
import { DASHBOARD_COLUMNS } from '../lib/types';

describe('getCachedApplications projection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes DASHBOARD_COLUMNS.join(",") to select()', async () => {
    await getCachedApplications('u1');
    expect(mockSelect).toHaveBeenCalledTimes(1);
    expect(mockSelect).toHaveBeenCalledWith(DASHBOARD_COLUMNS.join(','));
  });

  it('defines DASHBOARD_COLUMNS with the exact 10 columns and excludes heavy/unused columns', () => {
    expect(DASHBOARD_COLUMNS).toEqual([
      'id',
      'company_name',
      'role',
      'status',
      'date_applied',
      'role_fit',
      'culture_fit',
      'priority',
      'job_link',
      'created_at',
    ]);

    const excluded = [
      'raw_jd',
      'notes',
      'interview_notes',
      'tech_stack',
      'extraction_confidence',
      'user_id',
    ];
    for (const col of excluded) {
      expect(DASHBOARD_COLUMNS).not.toContain(col);
    }
  });

  it('filters by user_id and orders by created_at descending', async () => {
    await getCachedApplications('u1');
    expect(mockEq).toHaveBeenCalledWith('user_id', 'u1');
    expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('calls unstable_cache with applications-dashboard-u1 keyParts and preserved tags/revalidate', async () => {
    await getCachedApplications('u1');
    expect(mockUnstableCache).toHaveBeenCalledTimes(1);
    const [, keyParts, options] = mockUnstableCache.mock.calls[0];
    expect(keyParts).toEqual(['applications-dashboard-u1']);
    expect(options).toEqual({ tags: ['applications-u1'], revalidate: 60 });
  });
});
