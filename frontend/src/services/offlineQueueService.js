const DB_NAME = 'jeevraksha_offline_v2';
const STORE = 'queue';
const VERSION = 1;

const openDb = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(STORE)) {
      const store = db.createObjectStore(STORE, { keyPath: 'clientSubmissionId' });
      store.createIndex('status', 'status', { unique: false });
      store.createIndex('userId', 'userId', { unique: false });
      store.createIndex('createdAt', 'createdAt', { unique: false });
    }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const txRequest = async (mode, operation) => {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const request = operation(store);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

export const createClientSubmissionId = (prefix = 'web') =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

export const enqueueOffline = async ({ userId, type, payload, clientSubmissionId = createClientSubmissionId(type?.toLowerCase() || 'event') }) => {
  const item = {
    clientSubmissionId,
    userId,
    type,
    payload,
    status: 'PENDING',
    attempts: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastError: '',
  };
  await txRequest('readwrite', (store) => store.put(item));
  window.dispatchEvent(new CustomEvent('jeevraksha:offline-queue', { detail: item }));
  return item;
};

export const listOfflineQueue = async (userId = null) => {
  const all = await txRequest('readonly', (store) => store.getAll());
  return (all || []).filter((item) => !userId || item.userId === userId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
};

export const updateOfflineItem = async (item) => txRequest('readwrite', (store) => store.put({ ...item, updatedAt: new Date().toISOString() }));
export const removeOfflineItem = async (clientSubmissionId) => txRequest('readwrite', (store) => store.delete(clientSubmissionId));

export const drainOfflineQueue = async ({ userId, processors = {} }) => {
  if (!navigator.onLine) return { synced: 0, failed: 0, pending: (await listOfflineQueue(userId)).length };
  const items = (await listOfflineQueue(userId)).filter((item) => ['PENDING', 'FAILED'].includes(item.status));
  let synced = 0;
  let failed = 0;
  for (const item of items) {
    const processor = processors[item.type];
    if (!processor) continue;
    const syncing = { ...item, status: 'SYNCING', attempts: (item.attempts || 0) + 1, lastError: '' };
    await updateOfflineItem(syncing);
    try {
      await processor(syncing);
      await removeOfflineItem(item.clientSubmissionId);
      synced += 1;
    } catch (error) {
      await updateOfflineItem({ ...syncing, status: 'FAILED', lastError: error?.message || 'Sync failed.' });
      failed += 1;
    }
  }
  window.dispatchEvent(new CustomEvent('jeevraksha:offline-sync', { detail: { userId, synced, failed } }));
  return { synced, failed, pending: (await listOfflineQueue(userId)).length };
};
