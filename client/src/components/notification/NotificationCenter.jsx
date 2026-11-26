import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  X,
  Wifi,
  WifiOff,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

import { useSocket } from '../../context/SocketContext.jsx';
import Badge from '../common/Badge.jsx';

export const NotificationCenter = () => {
  const {
    isConnected,
    isReconnecting,
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    reconnect,
    isDemoMode,
  } = useSocket();

  const [isOpen, setIsOpen] = useState(false);

  // Filter overdue warning cases for high-priority persistent banner
  const overdueWarnings = notifications.filter(
    (n) => n.type === 'overdue_warning' || n.priority === 'urgent'
  );

  return (
    <div className="relative">
      {/* Bell Icon Trigger */}
      <button
        type="button"
        aria-label="Open notifications center"
        data-testid="notification-bell-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span
            data-testid="unread-notif-badge"
            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white animate-in zoom-in"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Slide-Down / Dropdown Notification Center */}
      {isOpen && (
        <div
          data-testid="notification-panel"
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2"
        >
          {/* Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand-teal" />
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Clinical Notifications
              </h3>
            </div>

            <div className="flex items-center gap-2">
              {/* Live Connection / Reconnect Indicator */}
              <div
                data-testid="socket-connection-status"
                onClick={reconnect}
                className="cursor-pointer text-[10px] flex items-center gap-1 font-mono px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700"
                title="Click to reconnect"
              >
                {isReconnecting ? (
                  <>
                    <RefreshCw className="w-3 h-3 text-amber-400 animate-spin" />
                    <span className="text-amber-400">Reconnecting...</span>
                  </>
                ) : isConnected ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-emerald-400">{isDemoMode ? 'Demo' : 'Live'}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-red-400" />
                    <span className="text-red-400">Offline</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close notification panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Overdue Warning Alert Bar if present */}
          {overdueWarnings.length > 0 && (
            <div
              data-testid="overdue-case-banner"
              className="p-3 bg-red-50 border-b border-red-200 text-red-900 text-xs flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                <span className="font-bold text-[11px]">
                  Overdue Urgent Cases Active ({overdueWarnings.length})
                </span>
              </div>
              <span className="text-[10px] text-red-700 font-mono font-bold uppercase">SLA Alert</span>
            </div>
          )}

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p>No new notifications</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isUrgent = notif.priority === 'urgent';
                return (
                  <div
                    key={notif.id}
                    data-testid={`notif-item-${notif.id}`}
                    onClick={() => markAsRead(notif.id)}
                    className={`p-3.5 text-xs transition-colors cursor-pointer hover:bg-slate-50 flex items-start gap-2.5 ${
                      !notif.isRead ? 'bg-teal-50/40' : 'bg-white'
                    }`}
                  >
                    <div className="mt-0.5">
                      {isUrgent ? (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      )}
                    </div>

                    <div className="flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 leading-tight">
                          {notif.title}
                        </span>
                        {!notif.isRead && (
                          <span className="w-2 h-2 rounded-full bg-brand-teal shrink-0" />
                        )}
                      </div>

                      <p className="text-slate-600 leading-relaxed text-[11px]">
                        {notif.messageEn}
                      </p>

                      {notif.messageTe && (
                        <p className="text-slate-500 font-telugu text-[10px] leading-tight">
                          {notif.messageTe}
                        </p>
                      )}

                      <span className="text-[10px] text-slate-400 font-mono block pt-1">
                        {new Date(notif.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Actions */}
          {notifications.length > 0 && (
            <div className="p-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500">
                {unreadCount} unread of {notifications.length}
              </span>
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-teal-700 hover:text-teal-800 font-semibold text-[11px]"
              >
                Mark all as read
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
