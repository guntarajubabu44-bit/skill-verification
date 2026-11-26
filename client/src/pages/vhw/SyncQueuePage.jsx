import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  Trash2,
  Wifi,
  WifiOff,
  ArrowLeft,
  ShieldCheck,
  FileText,
  AlertCircle,
  Database,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { useOnlineStatus } from '../../context/OnlineStatusContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { getAllSyncItems, removeSyncItem, clearOfflineQueue } from '../../db/offlineDb.js';

export const SyncQueuePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline, pendingCount, triggerSync, isSyncing, refreshPendingCount } = useOnlineStatus();
  const { addToast } = useToast();

  const [queueItems, setQueueItems] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'synced' | 'failed' | 'conflict'
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const items = await getAllSyncItems(user?.id || 'session-demo');
      setQueueItems(items);
    } catch (err) {
      console.error('Error reading offline queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [pendingCount]);

  const handleSyncNow = async () => {
    if (!isOnline) {
      addToast('Cannot sync while offline. Please connect to Wi-Fi or mobile network.', 'warning');
      return;
    }
    await triggerSync();
    await fetchItems();
  };

  const handleRemove = async (id) => {
    try {
      await removeSyncItem(id);
      await refreshPendingCount();
      await fetchItems();
      addToast('Queue item removed.', 'info');
    } catch (err) {
      addToast('Failed to remove item.', 'error');
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to purge the local offline queue? Unsynced records will be lost.')) {
      await clearOfflineQueue();
      await refreshPendingCount();
      await fetchItems();
      addToast('Offline queue purged.', 'info');
    }
  };

  // Filter items
  const filteredItems = queueItems.filter((item) => {
    if (filter === 'all') return true;
    return item.status === filter;
  });

  const counts = {
    all: queueItems.length,
    pending: queueItems.filter((i) => i.status === 'pending').length,
    synced: queueItems.filter((i) => i.status === 'synced' || i.status === 'applied').length,
    failed: queueItems.filter((i) => i.status === 'failed').length,
    conflict: queueItems.filter((i) => i.status === 'conflict').length,
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'synced':
      case 'applied':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Synced ✓ (Server Confirmed)
          </span>
        );
      case 'failed':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
            Failed Upload
          </span>
        );
      case 'conflict':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-purple-600" />
            Conflict Resolved
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
            Pending Upload
          </span>
        );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28">
      {/* Top Protocol Notice */}
      <DisclaimerBanner variant="demo" />

      {/* Header with Navigation and Sync Now Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/vhw')}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            Dashboard
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                Offline Sync & Queue Manager
              </h1>
              <span className="text-xs text-brand-teal-700 font-telugu">
                ఆఫ్‌లైన్ డేటా సింక్
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Client-encrypted Dexie IndexedDB with idempotency keys & duplicate replay protection.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSyncNow}
            isLoading={isSyncing}
            disabled={!isOnline || counts.pending === 0}
            leftIcon={<RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />}
            className="shadow-md min-h-[44px]"
          >
            {isSyncing ? 'Synchronizing...' : `Sync Now (${counts.pending} Pending)`}
          </Button>

          {queueItems.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              leftIcon={<Trash2 className="w-4 h-4" />}
              className="text-red-600 hover:bg-red-50 hover:border-red-200 min-h-[44px]"
            >
              Purge
            </Button>
          )}
        </div>
      </div>

      {/* Connectivity & Security Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Network Connectivity */}
        <Card className="p-4 flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
            isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
          }`}>
            {isOnline ? <Wifi className="w-6 h-6" /> : <WifiOff className="w-6 h-6" />}
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Network Status</span>
            <span className="text-sm font-extrabold text-slate-900">
              {isOnline ? 'Connected (Online)' : 'No Connection (Offline)'}
            </span>
            <p className="text-[11px] text-slate-500">
              {isOnline ? 'Auto-sync active on background trigger' : 'Records stored in local WebCrypto store'}
            </p>
          </div>
        </Card>

        {/* Card 2: WebCrypto Encryption */}
        <Card className="p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Storage Security</span>
            <span className="text-sm font-extrabold text-slate-900">
              AES-GCM-256 Encrypted
            </span>
            <p className="text-[11px] text-slate-500">
              Key derived from user session; wiped on logout
            </p>
          </div>
        </Card>

        {/* Card 3: Honest Status & Idempotency */}
        <Card className="p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Protocol Compliance</span>
            <span className="text-sm font-extrabold text-slate-900">
              Honest Status Guarantees
            </span>
            <p className="text-[11px] text-slate-500">
              Never marked synced until server confirms applied
            </p>
          </div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'all', label: `All Records (${counts.all})` },
          { key: 'pending', label: `Pending (${counts.pending})` },
          { key: 'synced', label: `Synced (${counts.synced})` },
          { key: 'failed', label: `Failed (${counts.failed})` },
          { key: 'conflict', label: `Conflict (${counts.conflict})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] ${
              filter === tab.key
                ? 'bg-brand-teal text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Queue Items List */}
      <div className="space-y-3">
        {loading ? (
          <Card className="p-8 text-center text-slate-400 text-sm">
            Reading encrypted local database...
          </Card>
        ) : filteredItems.length === 0 ? (
          <Card className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              No items in this queue category
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              When frontline screenings are performed without internet, they will be securely encrypted and queued here for automatic batch synchronization.
            </p>
          </Card>
        ) : (
          filteredItems.map((item) => (
            <Card
              key={item.idempotencyKey || item.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-slate-200 hover:border-slate-300 transition-all"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {getStatusBadge(item.status)}
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px] font-bold">
                    Patient: {item.patientCode}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 font-mono text-[11px] flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Encrypted
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <p className="font-mono text-[11px] text-slate-500">
                    <strong>IdempotencyKey:</strong> {item.idempotencyKey}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500">
                    <strong>ClientId:</strong> {item.clientId}
                  </p>
                  {item.payload?.notes && (
                    <p className="text-slate-700 italic">
                      "{item.payload.notes}"
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1">
                    <span>Created: {new Date(item.createdAt).toLocaleString()}</span>
                    {item.syncedAt && (
                      <span className="text-emerald-700 font-medium">
                        Synced: {new Date(item.syncedAt).toLocaleString()}
                      </span>
                    )}
                    {item.retryCount > 0 && (
                      <span>Retries: {item.retryCount}</span>
                    )}
                  </div>
                </div>

                {item.serverError && (
                  <div className="p-2.5 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200">
                    <strong>Server Error:</strong> {item.serverError}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label="Remove item from queue"
                  className="p-2.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default SyncQueuePage;
