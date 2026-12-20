import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  fetchArchives,
  fetchArchiveById,
  createArchive,
  deleteArchive,
  restoreArchive,
} from '../lib/data-source';

const LOCAL_MODE_MSG = 'Archives need an account for now. Local Mode support is coming.';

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
    it('rejects all archive functions with the expected message without calling fetch', async () => {
      await expect(fetchArchives(false)).rejects.toThrow(LOCAL_MODE_MSG);
      await expect(fetchArchiveById(false, 'arc-1')).rejects.toThrow(LOCAL_MODE_MSG);
      await expect(createArchive(false, 'Batch', null)).rejects.toThrow(LOCAL_MODE_MSG);
      await expect(deleteArchive(false, 'arc-1')).rejects.toThrow(LOCAL_MODE_MSG);
      await expect(restoreArchive(false, 'arc-1')).rejects.toThrow(LOCAL_MODE_MSG);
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
