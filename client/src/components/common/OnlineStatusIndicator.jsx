import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../../context/OnlineStatusContext.jsx';
import { Link } from 'react-router-dom';

export const OnlineStatusIndicator = ({ className = '' }) => {
  const { isOnline, pendingCount, isSyncing, triggerSync } = useOnlineStatus();

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {isOnline ? (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <Wifi className="w-3.5 h-3.5" />
          <span>Online</span>
        </div>
      ) : (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold animate-pulse">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode</span>
        </div>
      )}

      {pendingCount > 0 && (
        <Link
          to="/vhw/sync"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300 text-xs font-medium hover:bg-slate-200"
          title="Click to view offline queue"
        >
          <RefreshCw className={`w-3 h-3 text-brand-teal ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{pendingCount} Queued</span>
        </Link>
      )}
    </div>
  );
};

export default OnlineStatusIndicator;
