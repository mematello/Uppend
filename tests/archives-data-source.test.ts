import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  fetchArchives,
  fetchArchiveById,
  createArchive,
  deleteArchive,
  restoreArchive,
} from '../lib/data-source';
import * as localArchives from '../lib/local/archives';

vi.mock('../lib/local/archives', () => ({
  listLocalArchives: vi.fn(),
  getLocalArchive: vi.fn(),
  createLocalArchive: vi.fn(),
  deleteLocalArchive: vi.fn(),
  restoreLocalArchive: vi.fn(),
}));

describe('Archives data-source', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('signedIn === false (Local Mode)', () => {
    it('delegates fetchArchives to listLocalArchives without calling fetch', async () => {
      const items = [{ id: 'local_arc_1', name: 'Q4', item_count: 2, size_bytes: 128, created_at: '2026-12-20' }];
      vi.mocked(localArchives.listLocalArchives).mockResolvedValueOnce(items);

      const res = await fetchArchives(false);
      expect(localArchives.listLocalArchives).toHaveBeenCalledWith();
      expect(res).toEqual(items);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('delegates fetchArchiveById to getLocalArchive and returns null when missing', async () => {
      const archive = { id: 'local_arc_1', name: 'Q4', item_count: 1, schema_version: 1, created_at: '2026-12-20', items: [] };
      vi.mocked(localArchives.getLocalArchive).mockResolvedValueOnce(archive).mockResolvedValueOnce(null);

      const found = await fetchArchiveById(false, 'local_arc_1');
      expect(localArchives.getLocalArchive).toHaveBeenCalledWith('local_arc_1');
      expect(found).toEqual(archive);

      const missing = await fetchArchiveById(false, 'missing');
      expect(localArchives.getLocalArchive).toHaveBeenCalledWith('missing');
      expect(missing).toBeNull();
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('delegates createArchive to createLocalArchive with null ids and default remove=false', async () => {
      const meta = { id: 'local_arc_1', name: 'Batch', item_count: 3, size_bytes: 256, removed: false, created_at: '2026-12-20' };
      vi.mocked(localArchives.createLocalArchive).mockResolvedValueOnce(meta);

      const res = await createArchive(false, 'Batch', null);
      expect(localArchives.createLocalArchive).toHaveBeenCalledWith('Batch', null, false);
      expect(res).toEqual(meta);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('delegates createArchive to createLocalArchive with explicit ids and remove=true', async () => {
      const meta = { id: 'local_arc_2', name: 'Selected', item_count: 2, size_bytes: 180, removed: true, created_at: '2026-12-20' };
      vi.mocked(localArchives.createLocalArchive).mockResolvedValueOnce(meta);

      const res = await createArchive(false, 'Selected', ['id-1', 'id-2'], true);
      expect(localArchives.createLocalArchive).toHaveBeenCalledWith('Selected', ['id-1', 'id-2'], true);
      expect(res).toEqual(meta);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('delegates deleteArchive to deleteLocalArchive without calling fetch', async () => {
      vi.mocked(localArchives.deleteLocalArchive).mockResolvedValueOnce(undefined);

      await deleteArchive(false, 'local_arc_1');
      expect(localArchives.deleteLocalArchive).toHaveBeenCalledWith('local_arc_1');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('delegates restoreArchive to restoreLocalArchive without calling fetch', async () => {
      const restored = { inserted: 2, skipped: 1 };
      vi.mocked(localArchives.restoreLocalArchive).mockResolvedValueOnce(restored);

      const res = await restoreArchive(false, 'local_arc_1');
      expect(localArchives.restoreLocalArchive).toHaveBeenCalledWith('local_arc_1');
      expect(res).toEqual(restored);
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('fetchArchives', () => {
    it('calls GET /api/archives and returns result.data', async () => {
      const items = [{ id: 'a1', name: 'Q4', item_count: 3, created_at: '2026-12-20' }];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: items }),
      });

      const res = await fetchArchives(true);
      expect(mockFetch).toHaveBeenCalledWith('/api/archives');
      expect(res).toEqual(items);
    });

    it('propagates API error message on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Failed to load archives' }),
      });

      await expect(fetchArchives(true)).rejects.toThrow('Failed to load archives');
    });
  });

  describe('fetchArchiveById', () => {
    it('calls GET /api/archives/[id] and returns result.data', async () => {
      const archive = { id: 'a1', name: 'Q4', item_count: 1, schema_version: 1, created_at: '2026-12-20', items: [] };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: archive }),
      });

      const res = await fetchArchiveById(true, 'a1');
      expect(mockFetch).toHaveBeenCalledWith('/api/archives/a1');
      expect(res).toEqual(archive);
    });

    it('returns null on 404', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Archive not found' }),
      });

      const res = await fetchArchiveById(true, 'missing');
      expect(res).toBeNull();
    });

    it('propagates API error message on other non-ok status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: 'Invalid archive ID' }),
      });

      await expect(fetchArchiveById(true, 'bad')).rejects.toThrow('Invalid archive ID');
    });
  });

  describe('createArchive', () => {
    it('sends POST /api/archives without ids when ids is null', async () => {
      const meta = { id: 'a1', name: 'All Apps', item_count: 5, created_at: '2026-12-20' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: meta }),
      });

      const res = await createArchive(true, 'All Apps', null);
      expect(mockFetch).toHaveBeenCalledWith('/api/archives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'All Apps', remove: false }),
      });
      expect(res).toEqual(meta);
    });

    it('sends POST /api/archives with ids array and remove=true when provided', async () => {
      const meta = { id: 'a2', name: 'Selected', item_count: 2, created_at: '2026-12-20', removed: true };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: meta }),
      });

      const res = await createArchive(true, 'Selected', ['id-1', 'id-2'], true);
      expect(mockFetch).toHaveBeenCalledWith('/api/archives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Selected', ids: ['id-1', 'id-2'], remove: true }),
      });
      expect(res).toEqual(meta);
    });

    it('propagates API error message on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Archive limit reached (max 20)' }),
      });

      await expect(createArchive(true, 'Batch', null)).rejects.toThrow(
        'Archive limit reached (max 20)'
      );
    });
  });

  describe('deleteArchive', () => {
    it('calls DELETE /api/archives/[id]', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });

      await deleteArchive(true, 'a1');
      expect(mockFetch).toHaveBeenCalledWith('/api/archives/a1', {
        method: 'DELETE',
      });
    });

    it('propagates API error message on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Failed to delete archive' }),
      });

      await expect(deleteArchive(true, 'a1')).rejects.toThrow('Failed to delete archive');
    });
  });

  describe('restoreArchive', () => {
    it('calls POST /api/archives/[id]/restore and returns result.data', async () => {
      const restored = { inserted: 4, skipped: 1 };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: restored }),
      });

      const res = await restoreArchive(true, 'a1');
      expect(mockFetch).toHaveBeenCalledWith('/api/archives/a1/restore', {
        method: 'POST',
      });
      expect(res).toEqual(restored);
    });

    it('propagates API error message on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Archive not found' }),
      });

      await expect(restoreArchive(true, 'a1')).rejects.toThrow('Archive not found');
    });
  });
});
