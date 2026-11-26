import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db, getPendingSyncItems, updateSyncStatus } from '../db/offlineDb.js';
import { screeningApi } from '../api/screeningApi.js';
import { useToast } from '../components/common/Toast.jsx';

const OnlineStatusContext = createContext({
  isOnline: true,
  pendingCount: 0,
  triggerSync: async () => {},
  refreshPendingCount: () => {},
});

export const OnlineStatusProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const { addToast } = useToast();

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await db.syncQueue.where('status').equals('pending').count();
      setPendingCount(count);
    } catch {
      // IndexedDB might not be available
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);

    try {
      const pendingItems = await getPendingSyncItems();
      if (pendingItems.length === 0) {
        setIsSyncing(false);
        return;
      }

      const syncPayload = pendingItems.map((item) => ({
        idempotencyKey: item.idempotencyKey,
        clientId: item.clientId,
        action: 'create_screening',
        clientVersion: 1,
        payload: item.payload,
      }));

      const syncResult = await screeningApi.syncBatch(syncPayload);

      // Process results and update each item's status honestly
      for (const res of syncResult.results || []) {
        await updateSyncStatus(res.idempotencyKey, {
          status: res.status === 'applied' ? 'synced' : res.status,
          serverResponse: res,
        });
      }

      await refreshPendingCount();
      addToast(`Synchronized ${syncResult.appliedCount || pendingItems.length} records to server.`, 'success');
    } catch (err) {
      addToast('Sync failed. Records remain safely queued in offline storage.', 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, refreshPendingCount, addToast]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, 15000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [triggerSync, refreshPendingCount]);

  return (
    <OnlineStatusContext.Provider
      value={{ isOnline, pendingCount, triggerSync, refreshPendingCount, isSyncing }}
    >
      {children}
    </OnlineStatusContext.Provider>
  );
};

export const useOnlineStatus = () => useContext(OnlineStatusContext);
export default OnlineStatusProvider;
