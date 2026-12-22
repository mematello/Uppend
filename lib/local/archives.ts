import { getDb, STORE_APPLICATIONS, STORE_ARCHIVES } from './db';
import {
  ApplicationArchive,
  ApplicationArchiveMeta,
  RestoreResult,
} from '../types';
import {
  planLocalRestore,
  prepareLocalArchive,
  utf8ByteLength,
} from '../utils/local-archive';

function generateArchiveId(): string {
  return 'local_arc_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now();
}

function generateAppId(): string {
  return 'local_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now();
}

function closeOnTxEnd(db: IDBDatabase, tx: IDBTransaction): void {
  const close = () => db.close();
  tx.addEventListener('complete', close, { once: true });
  tx.addEventListener('abort', close, { once: true });
  tx.addEventListener('error', close, { once: true });
}

function stripArchiveItems(archive: ApplicationArchive): ApplicationArchiveMeta {
  const sizeBytes =
    typeof archive.size_bytes === 'number'
      ? archive.size_bytes
      : utf8ByteLength(JSON.stringify(archive.items ?? []));
  return {
    id: archive.id,
    name: archive.name,
    item_count: archive.item_count,
    size_bytes: sizeBytes,
    created_at: archive.created_at,
  };
}

export async function listLocalArchives(): Promise<ApplicationArchiveMeta[]> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ARCHIVES, 'readonly');
    closeOnTxEnd(db, tx);

    const store = tx.objectStore(STORE_ARCHIVES);
    const req = store.getAll();

    req.onsuccess = () => {
      const archives = (req.result as ApplicationArchive[]) || [];
      archives.sort((a, b) => {
        const ca = a.created_at || '';
        const cb = b.created_at || '';
        return ca > cb ? -1 : ca < cb ? 1 : 0;
      });
      resolve(archives.map(stripArchiveItems));
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to list local archives'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function getLocalArchive(id: string): Promise<ApplicationArchive | null> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ARCHIVES, 'readonly');
    closeOnTxEnd(db, tx);

    const store = tx.objectStore(STORE_ARCHIVES);
    const req = store.get(id);

    req.onsuccess = () => resolve((req.result as ApplicationArchive) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to load local archive'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function getAllLocalArchives(): Promise<ApplicationArchive[]> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ARCHIVES, 'readonly');
    closeOnTxEnd(db, tx);

    const store = tx.objectStore(STORE_ARCHIVES);
    const req = store.getAll();

    req.onsuccess = () => resolve((req.result as ApplicationArchive[]) || []);
    req.onerror = () => reject(req.error ?? new Error('Failed to load local archives'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function createLocalArchive(
  name: string,
  ids: string[] | null,
  remove: boolean = false
): Promise<ApplicationArchiveMeta> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_ARCHIVES, STORE_APPLICATIONS], 'readwrite');
    closeOnTxEnd(db, tx);

    const archiveStore = tx.objectStore(STORE_ARCHIVES);
    const appStore = tx.objectStore(STORE_APPLICATIONS);

    const getArchivesReq = archiveStore.getAll();
    const getAppsReq = appStore.getAll();

    let archivesLoaded: ApplicationArchive[] | null = null;
    let appsLoaded: Record<string, unknown>[] | null = null;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      try {
        tx.abort();
      } catch {
        // ignore if already finished
      }
      reject(err);
    };

    const tryPrepare = () => {
      if (archivesLoaded === null || appsLoaded === null || settled) return;

      const existingTotalBytes = archivesLoaded.reduce(
        (sum, arc) =>
          sum +
          (typeof arc.size_bytes === 'number'
            ? arc.size_bytes
            : utf8ByteLength(JSON.stringify(arc.items ?? []))),
        0
      );

      const prepared = prepareLocalArchive({
        apps: appsLoaded,
        ids,
        name,
        existingCount: archivesLoaded.length,
        existingTotalBytes,
        now: new Date(),
        newId: generateArchiveId,
      });

      if (!prepared.ok) {
        fail(new Error(prepared.error));
        return;
      }

      archiveStore.put(prepared.archive);
      if (remove) {
        for (const item of prepared.archive.items) {
          appStore.delete(item.id);
        }
      }

      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve({ ...prepared.meta, removed: remove });
      };
    };

    getArchivesReq.onsuccess = () => {
      archivesLoaded = (getArchivesReq.result as ApplicationArchive[]) || [];
      tryPrepare();
    };
    getAppsReq.onsuccess = () => {
      appsLoaded = (getAppsReq.result as Record<string, unknown>[]) || [];
      tryPrepare();
    };

    getArchivesReq.onerror = () =>
      fail(getArchivesReq.error ?? new Error('Failed to read local archives'));
    getAppsReq.onerror = () =>
      fail(getAppsReq.error ?? new Error('Failed to read local applications'));
    tx.onerror = () => fail(tx.error ?? new Error('Failed to create local archive'));
    tx.onabort = () => fail(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function deleteLocalArchive(id: string): Promise<void> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ARCHIVES, 'readwrite');
    closeOnTxEnd(db, tx);

    const store = tx.objectStore(STORE_ARCHIVES);
    store.delete(id);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete local archive'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function restoreLocalArchive(id: string): Promise<RestoreResult> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_ARCHIVES, STORE_APPLICATIONS], 'readwrite');
    closeOnTxEnd(db, tx);

    const archiveStore = tx.objectStore(STORE_ARCHIVES);
    const appStore = tx.objectStore(STORE_APPLICATIONS);

    const getArchiveReq = archiveStore.get(id);
    const getAppsReq = appStore.getAll();

    let archiveResult: ApplicationArchive | undefined | null = null;
    let archiveDone = false;
    let appsLoaded: Record<string, unknown>[] | null = null;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      try {
        tx.abort();
      } catch {
        // ignore if already finished
      }
      reject(err);
    };

    const tryRestore = () => {
      if (!archiveDone || appsLoaded === null || settled) return;

      if (!archiveResult) {
        fail(new Error('Archive not found'));
        return;
      }

      const items = Array.isArray(archiveResult.items) ? archiveResult.items : [];
      const plan = planLocalRestore(items, appsLoaded, {
        now: new Date(),
        newId: generateAppId,
      });

      for (const row of plan.toInsert) {
        appStore.put(row);
      }

      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve({ inserted: plan.toInsert.length, skipped: plan.skipped });
      };
    };

    getArchiveReq.onsuccess = () => {
      archiveResult = (getArchiveReq.result as ApplicationArchive | undefined) ?? null;
      archiveDone = true;
      tryRestore();
    };
    getAppsReq.onsuccess = () => {
      appsLoaded = (getAppsReq.result as Record<string, unknown>[]) || [];
      tryRestore();
    };

    getArchiveReq.onerror = () =>
      fail(getArchiveReq.error ?? new Error('Failed to read local archive'));
    getAppsReq.onerror = () =>
      fail(getAppsReq.error ?? new Error('Failed to read local applications'));
    tx.onerror = () => fail(tx.error ?? new Error('Failed to restore local archive'));
    tx.onabort = () => fail(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function getLocalDataCounts(): Promise<{ applications: number; archives: number }> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_APPLICATIONS, STORE_ARCHIVES], 'readonly');
    closeOnTxEnd(db, tx);

    const appReq = tx.objectStore(STORE_APPLICATIONS).count();
    const arcReq = tx.objectStore(STORE_ARCHIVES).count();

    let appCount: number | null = null;
    let arcCount: number | null = null;

    const done = () => {
      if (appCount !== null && arcCount !== null) {
        resolve({ applications: appCount, archives: arcCount });
      }
    };

    appReq.onsuccess = () => {
      appCount = appReq.result;
      done();
    };
    arcReq.onsuccess = () => {
      arcCount = arcReq.result;
      done();
    };
    appReq.onerror = () => reject(appReq.error ?? new Error('Failed to count local applications'));
    arcReq.onerror = () => reject(arcReq.error ?? new Error('Failed to count local archives'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

export async function clearLocalApplications(): Promise<void> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_APPLICATIONS, 'readwrite');
    closeOnTxEnd(db, tx);

    tx.objectStore(STORE_APPLICATIONS).clear();

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear local applications'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}
