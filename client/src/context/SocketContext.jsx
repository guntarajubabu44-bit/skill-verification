import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { DEMO_DATA_ENABLED } from '../config/dataMode.js';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notificationApi.js';

const SocketContext = createContext({
  isConnected: false,
  isReconnecting: false,
  notifications: [],
  unreadCount: 0,
  markAsRead: () => {},
  markAllAsRead: () => {},
  addNotification: () => {},
  reconnect: () => {},
});

const DEMO_NOTIFICATIONS = [
  {
    id: 'notif-001',
    title: 'Urgent Referral Received',
    messageEn: 'New high-priority referral for patient Korra Devudu (AD-GMAD-2026-0042) from PHC G. Madugula.',
    messageTe: 'PHC జి. మడుగుల నుండి రోగి కొర్ర దేవుడు (AD-GMAD-2026-0042) కొరకు అత్యవసర రెఫరల్ వచ్చింది.',
    priority: 'urgent',
    timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    isRead: false,
    type: 'referral_created',
  },
  {
    id: 'notif-002',
    title: 'Teleconsultation Appointment Scheduled',
    messageEn: 'Tele-oncology slot confirmed for tomorrow at 10:00 AM with Dr. A. K. Rao (KGH).',
    messageTe: 'రేపు ఉదయం 10:00 గంటలకు డాక్టర్ ఎ. కె. రావుతో వీడియో సంప్రదింపు స్లాట్ ఖరారైంది.',
    priority: 'routine',
    timestamp: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    isRead: false,
    type: 'appointment_booked',
  },
  {
    id: 'notif-003',
    title: 'Overdue Case Warning: SLA Elapsed',
    messageEn: 'Patient Korra Devudu referral pending specialist evaluation > 24 hours. Escalation notice logged.',
    messageTe: 'రోగి రెఫరల్ సమీక్ష 24 గంటల కంటే ఎక్కువ ఆలస్యమైంది. దయచేసి తక్షణమే చర్య తీసుకోండి.',
    priority: 'urgent',
    timestamp: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    isRead: false,
    type: 'overdue_warning',
  },
];

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(DEMO_DATA_ENABLED);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [notifications, setNotifications] = useState(
    DEMO_DATA_ENABLED ? DEMO_NOTIFICATIONS : []
  );

  const refreshNotifications = useCallback(async () => {
    if (DEMO_DATA_ENABLED || !user) return;

    try {
      const records = await getNotifications();
      setNotifications(records.map((record) => ({
        ...record,
        id: String(record._id || record.id),
        timestamp: record.dispatchedAt || record.createdAt || record.timestamp,
      })));
    } catch {
      return;
    }
  }, [user]);

  useEffect(() => {
    if (DEMO_DATA_ENABLED) return undefined;
    setNotifications([]);
    setIsConnected(false);
    if (!user) return undefined;

    const token = window.localStorage.getItem('aarogya_token') || window.sessionStorage.getItem('aarogya_token');
    if (!token || token.startsWith('demo-jwt-')) return undefined;

    const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      auth: { token },
      autoConnect: false,
    });
    socketRef.current = socket;
    socket.on('connect', () => {
      setIsConnected(true);
      setIsReconnecting(false);
      refreshNotifications();
    });
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => {
      setIsConnected(false);
      setIsReconnecting(false);
    });
    socket.on('notification', (notification) => {
      const formatted = {
        ...notification,
        id: String(notification._id || notification.id),
        timestamp: notification.timestamp || notification.dispatchedAt || new Date().toISOString(),
        isRead: false,
      };
      setNotifications((prev) => [formatted, ...prev]);
    });
    socket.connect();
    refreshNotifications();
    const timer = window.setInterval(refreshNotifications, 15000);
    return () => {
      window.clearInterval(timer);
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [refreshNotifications, user]);

  // Mark a single notification as read
  const markAsRead = useCallback((id) => {
    if (!DEMO_DATA_ENABLED) {
      markNotificationRead(id)
        .then(() => setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))))
        .catch(() => setIsConnected(false));
      return;
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(() => {
    if (!DEMO_DATA_ENABLED) {
      markAllNotificationsRead()
        .then(() => setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true }))))
        .catch(() => setIsConnected(false));
      return;
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  // Add new notification (via Socket.IO event or local dispatch)
  const addNotification = useCallback((newNotif) => {
    const formatted = {
      id: newNotif.id || `notif-${Date.now()}`,
      title: newNotif.title || 'Clinical Alert',
      messageEn: newNotif.messageEn || newNotif.message || '',
      messageTe: newNotif.messageTe || '',
      priority: newNotif.priority || 'routine',
      timestamp: newNotif.timestamp || new Date().toISOString(),
      isRead: false,
      type: newNotif.type || 'alert',
    };
    setNotifications((prev) => [formatted, ...prev]);
  }, []);

  // Manual reconnect simulation
  const reconnect = useCallback(() => {
    if (!DEMO_DATA_ENABLED) {
      const socket = socketRef.current;
      if (!socket) return;
      setIsReconnecting(true);
      if (socket.connected) {
        refreshNotifications().finally(() => setIsReconnecting(false));
      } else {
        socket.connect();
      }
      return;
    }
    setIsReconnecting(true);
    setIsConnected(false);
    setTimeout(() => {
      setIsReconnecting(false);
      setIsConnected(true);
    }, 800);
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        isReconnecting,
        notifications,
        isDemoMode: DEMO_DATA_ENABLED,
        unreadCount,
        markAsRead,
        markAllAsRead,
        addNotification,
        reconnect,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
export default SocketContext;
