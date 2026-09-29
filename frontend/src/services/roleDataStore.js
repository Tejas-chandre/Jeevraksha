import { apiFetch } from './apiClient';

// ============================================================
// JEEVRAKSHA ROLE DATA STORE
// ============================================================
// Purpose:
// 1. Keep a fast local cache for the currently authenticated user.
// 2. Persist every change to the backend/MongoDB.
// 3. Notify every Farmer page when data changes.
// 4. Allow Dashboard, Livestock, Health Records, Alerts, etc.
//    to immediately reflect the same data.
// ============================================================

const cache = new Map();

const clone = (value) => {
  if (value === undefined || value === null) {
    return value;
  }

  return JSON.parse(JSON.stringify(value));
};

const keyFor = (userId, collection) => {
  return `${userId}:${collection}`;
};

// ------------------------------------------------------------
// GLOBAL DATA-SYNC EVENT
// ------------------------------------------------------------

const notifyDataSync = (userId, collection, items, status = 'updated') => {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(
    new CustomEvent('jeevraksha:data-sync', {
      detail: {
        userId,
        collection,
        items: clone(items),
        status,
        timestamp: Date.now(),
      },
    })
  );
};

// ------------------------------------------------------------
// READ CACHE
// ------------------------------------------------------------

export const getCachedCollection = (userId, collection) => {
  if (!userId) {
    return [];
  }

  return clone(cache.get(keyFor(userId, collection)) || []);
};

// ------------------------------------------------------------
// WRITE CACHE
// ------------------------------------------------------------

export const setCachedCollection = (
  userId,
  collection,
  items,
  options = {}
) => {
  if (!userId) {
    return [];
  }

  const safe = Array.isArray(items) ? clone(items) : [];

  cache.set(keyFor(userId, collection), safe);

  // Notify all currently mounted pages.
  if (!options.silent) {
    notifyDataSync(userId, collection, safe, options.status || 'updated');
  }

  return clone(safe);
};

// ------------------------------------------------------------
// REPLACE ENTIRE COLLECTION
// ------------------------------------------------------------

export const persistCollection = async (
  userId,
  collection,
  items
) => {
  const safe = setCachedCollection(userId, collection, items);

  if (!userId) {
    throw new Error('Authentication is required.');
  }

  try {
    const response = await apiFetch(`/data/${collection}`, {
      method: 'PUT',
      body: JSON.stringify({
        items: safe,
      }),
    });

    // Backend confirmed the database write.
    notifyDataSync(
      userId,
      collection,
      safe,
      'saved'
    );

    return response;
  } catch (error) {
    console.error(
      `[JeevRaksha] MongoDB save failed for ${collection}:`,
      error
    );

    // Keep the UI synchronized, but clearly mark that the
    // backend write failed.
    notifyDataSync(
      userId,
      collection,
      safe,
      'save-failed'
    );

    throw error;
  }
};

// ------------------------------------------------------------
// SAVE ONE RECORD
// ------------------------------------------------------------

export const persistSingle = async (
  userId,
  collection,
  item
) => {
  if (!userId) {
    throw new Error('Authentication is required.');
  }

  const safeItem = item ? clone(item) : {};

  // Update local state immediately.
  setCachedCollection(
    userId,
    collection,
    item ? [safeItem] : []
  );

  try {
    const response = await apiFetch(
      `/data/${collection}/single`,
      {
        method: 'PUT',
        body: JSON.stringify(safeItem),
      }
    );

    const saved =
      response?.data?.item ||
      safeItem;

    setCachedCollection(
      userId,
      collection,
      saved ? [saved] : [],
      {
        status: 'saved',
      }
    );

    return clone(saved);
  } catch (error) {
    console.error(
      `[JeevRaksha] MongoDB save failed for ${collection}:`,
      error
    );

    notifyDataSync(
      userId,
      collection,
      [safeItem],
      'save-failed'
    );

    throw error;
  }
};

// ------------------------------------------------------------
// CREATE ONE DATABASE RECORD
// ------------------------------------------------------------

export const createRecord = async (
  userId,
  collection,
  item
) => {
  if (!userId) {
    throw new Error(
      'Authentication is required to create data.'
    );
  }

  const response = await apiFetch(
    `/data/${collection}`,
    {
      method: 'POST',
      body: JSON.stringify(item),
    }
  );

  const saved =
    response?.data?.item ||
    item;

  const current =
    getCachedCollection(
      userId,
      collection
    );

  const next = [
    saved,
    ...current.filter(
      (existing) =>
        existing._recordId !== saved._recordId &&
        existing.id !== saved.id
    ),
  ];

  setCachedCollection(
    userId,
    collection,
    next,
    {
      status: 'saved',
    }
  );

  return clone(saved);
};

// ------------------------------------------------------------
// HYDRATE FROM MONGODB
// ------------------------------------------------------------

export const hydrateCollections = async (
  userId,
  collections
) => {
  if (!userId || !collections?.length) {
    return {};
  }

  const response = await apiFetch(
    '/data/hydrate',
    {
      method: 'POST',
      body: JSON.stringify({
        collections,
      }),
    }
  );

  const data =
    response?.data?.data ||
    {};

  Object.entries(data).forEach(
    ([collection, items]) => {
      // Silent during initial authentication hydration.
      // The user has not necessarily been mounted yet.
      setCachedCollection(
        userId,
        collection,
        items,
        {
          silent: true,
        }
      );
    }
  );

  return clone(data);
};

// ------------------------------------------------------------
// FORCE REFRESH ONE COLLECTION FROM DATABASE
// ------------------------------------------------------------

export const refreshCollection = async (
  userId,
  collection
) => {
  if (!userId) {
    return [];
  }

  const response = await apiFetch(
    `/data/${collection}`
  );

  const items =
    response?.data?.items ||
    [];

  setCachedCollection(
    userId,
    collection,
    items,
    {
      status: 'saved',
    }
  );

  return clone(items);
};

// ------------------------------------------------------------
// CLEAR USER CACHE ON LOGOUT
// ------------------------------------------------------------

export const clearUserCache = (
  userId
) => {
  if (!userId) {
    return;
  }

  [...cache.keys()].forEach((key) => {
    if (key.startsWith(`${userId}:`)) {
      cache.delete(key);
    }
  });
};

// ------------------------------------------------------------
// CLEAR EVERYTHING
// ------------------------------------------------------------

export const clearAllCache = () => {
  cache.clear();
};