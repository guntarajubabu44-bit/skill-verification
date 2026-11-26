import Dexie from 'dexie';
import { encryptRecord, decryptRecord } from '../utils/crypto.js';

class InMemoryTable {
  constructor() {
    this.items = [];
    this._nextId = 1;
  }

  async put(entry) {
    if (!entry.id) {
      entry.id = this._nextId++;
    }
    const idx = this.items.findIndex(
      (item) => item.id === entry.id || (entry.idempotencyKey && item.idempotencyKey === entry.idempotencyKey)
    );
    if (idx >= 0) {
      this.items[idx] = { ...this.items[idx], ...entry };
      return this.items[idx].id;
    }
    this.items.push({ ...entry });
    return entry.id;
  }

  where(field) {
    return {
      equals: (val) => ({
        toArray: async () => this.items.filter((item) => item[field] === val),
        first: async () => this.items.find((item) => item[field] === val),
        count: async () => this.items.filter((item) => item[field] === val).length,
      }),
    };
  }

  reverse() {
    return {
      toArray: async () => [...this.items].reverse(),
    };
  }

  async update(id, updates) {
    const item = this.items.find((i) => i.id === id);
    if (item) {
      Object.assign(item, updates);
      return 1;
    }
    return 0;
  }

  async delete(id) {
    this.items = this.items.filter((i) => i.id !== id);
  }

  async clear() {
    this.items = [];
    this._nextId = 1;
  }
}

export class OfflineDatabase extends Dexie {
  constructor() {
    super('AarogyaDrishtiOfflineDB');
    this.version(1).stores({
      syncQueue: '++id, &idempotencyKey, clientId, status, createdAt, syncedAt',
      cachedPatients: '++id, &patientCode, village, mandal, updatedAt',
    });
  }
}

// Check if IndexedDB is supported in the current environment
const hasIndexedDB =
  typeof window !== 'undefined' &&
  (typeof window.indexedDB !== 'undefined' || typeof indexedDB !== 'undefined');

export const db = hasIndexedDB
  ? new OfflineDatabase()
  : {
      syncQueue: new InMemoryTable(),
      cachedPatients: new InMemoryTable(),
    };

/**
 * Enqueue an offline screening record with WebCrypto encryption
 * @param {Object} screeningData - Plain screening payload
 * @param {string} [sessionSecret] - User credential for key derivation
 * @returns {Promise<number>} Inserted record ID
 */
export async function enqueueOfflineScreening(screeningData, sessionSecret = 'aarogya-vhw-session') {
  const clientId = screeningData.clientId || `client-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const idempotencyKey = screeningData.idempotencyKey || `idemp-${clientId}`;

  // Encrypt sensitive patient PII and clinical notes before storing in IndexedDB
  const encryptedEnvelope = await encryptRecord(screeningData, sessionSecret);

  const entry = {
    idempotencyKey,
    clientId,
    status: 'pending', // 'pending' | 'synced' | 'failed' | 'conflict'
    encryptedEnvelope, // Stored encrypted
    recordType: 'screening',
    patientCode: screeningData.patientCode || 'AD-LOCAL',
    createdAt: new Date().toISOString(),
    syncedAt: null,
    retryCount: 0,
    serverError: null,
  };

  const id = await db.syncQueue.put(entry);
  return { id, clientId, idempotencyKey };
}

/**
 * Retrieve all pending items ready for background sync, decrypting each item
 * @param {string} [sessionSecret]
 * @returns {Promise<Array>} Decrypted pending sync items
 */
export async function getPendingSyncItems(sessionSecret = 'aarogya-vhw-session') {
  const pendingRecords = await db.syncQueue
    .where('status')
    .equals('pending')
    .toArray();

  const decrypted = [];
  for (const rec of pendingRecords) {
    try {
      const payload = await decryptRecord(rec.encryptedEnvelope, sessionSecret);
      decrypted.push({
        ...rec,
        payload,
      });
    } catch (err) {
      decrypted.push({
        ...rec,
        payload: null,
        decryptionError: err.message,
      });
    }
  }

  return decrypted;
}

/**
 * Retrieve all sync items for the sync queue management UI (pending, synced, failed, conflict)
 * @param {string} [sessionSecret]
 * @returns {Promise<Array>}
 */
export async function getAllSyncItems(sessionSecret = 'aarogya-vhw-session') {
  const records = await db.syncQueue.reverse().toArray();

  const results = [];
  for (const rec of records) {
    try {
      const payload = await decryptRecord(rec.encryptedEnvelope, sessionSecret);
      results.push({
        ...rec,
        payload,
      });
    } catch {
      results.push({
        ...rec,
        payload: { summary: 'Encrypted offline payload' },
      });
    }
  }

  return results;
}

/**
 * Update the status of a sync item after server response (honest status)
 * @param {string} idempotencyKey
 * @param {Object} updateData - { status, serverResponse, error }
 */
export async function updateSyncStatus(idempotencyKey, { status, serverResponse = null, error = null }) {
  const existing = await db.syncQueue.where('idempotencyKey').equals(idempotencyKey).first();
  if (existing) {
    await db.syncQueue.update(existing.id, {
      status,
      syncedAt: status === 'applied' || status === 'synced' ? new Date().toISOString() : existing.syncedAt,
      serverResponse,
      serverError: error,
      retryCount: (existing.retryCount || 0) + 1,
    });
  }
}

/**
 * Remove an item from the queue
 * @param {number} id
 */
export async function removeSyncItem(id) {
  await db.syncQueue.delete(id);
}

/**
 * Clear all sync items (e.g., on logout to enforce local data purge)
 */
export async function clearOfflineQueue() {
  await db.syncQueue.clear();
}
