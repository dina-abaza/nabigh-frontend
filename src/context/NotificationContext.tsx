'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Socket } from 'socket.io-client';
import { api } from '@/lib/api';
import { createNotificationSocket } from '@/lib/socket';
import { useAuth } from '@/context/AuthContext';
import type { AppNotification, Pagination } from '@/lib/types';

const PAGE_SIZE = 20;

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastToken, setLastToken] = useState(token);
  const socketRef = useRef<Socket | null>(null);

  if (token !== lastToken) {
    setLastToken(token);
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setPagination(null);
    }
  }

  const fetchUnreadCount = useCallback(async () => {
    const response = await api.get('/notifications/unread-count');
    setUnreadCount(response.data.data.count);
  }, []);

  const fetchPage = useCallback(async (page: number) => {
    const response = await api.get('/notifications', { params: { page, limit: PAGE_SIZE } });
    const { notifications: items, pagination: nextPagination } = response.data.data;
    setPagination(nextPagination);
    return items as AppNotification[];
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const [items] = await Promise.all([fetchPage(1), fetchUnreadCount()]);
      setNotifications(items);
    } finally {
      setIsLoading(false);
    }
  }, [fetchPage, fetchUnreadCount]);

  const loadMore = useCallback(async () => {
    if (!pagination || pagination.page >= pagination.pages) return;
    const items = await fetchPage(pagination.page + 1);
    setNotifications((previous) => [...previous, ...items]);
  }, [fetchPage, pagination]);

  const markAsRead = useCallback(async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    const readAt = new Date().toISOString();
    setNotifications((previous) =>
      previous.map((item) => (item._id === id ? { ...item, readAt } : item)),
    );
    setUnreadCount((count) => Math.max(0, count - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await api.patch('/notifications/read-all');
    const readAt = new Date().toISOString();
    setNotifications((previous) => previous.map((item) => ({ ...item, readAt })));
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    let isMounted = true;

    async function bootstrap() {
      setIsLoading(true);
      try {
        const [items] = await Promise.all([fetchPage(1), fetchUnreadCount()]);
        if (isMounted) setNotifications(items);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    bootstrap();

    const socket = createNotificationSocket(token);
    socketRef.current = socket;

    function handleNew(notification: AppNotification) {
      setNotifications((previous) => [notification, ...previous]);
      setUnreadCount((count) => count + 1);
    }

    // Re-sync on every (re)connect: catches notifications that arrived
    // while this tab was offline, per the backend's own guidance.
    socket.on('connect', refresh);
    socket.on('notification:new', handleNew);
    socket.connect();

    return () => {
      isMounted = false;
      socket.off('connect', refresh);
      socket.off('notification:new', handleNew);
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, isLoading, hasMore: !!pagination && pagination.page < pagination.pages, loadMore, markAsRead, markAllAsRead, refresh }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
