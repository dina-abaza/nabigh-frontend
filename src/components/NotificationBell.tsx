'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { formatRelativeTime, getNotificationHref } from '@/lib/notifications';
import type { AppNotification } from '@/lib/types';

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.73 21a2 2 0 01-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NotificationBell() {
  const { user } = useAuth();
  const { notifications, unreadCount, isLoading, hasMore, loadMore, markAsRead, markAllAsRead } =
    useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!user) return null;

  function handleItemClick(notification: AppNotification) {
    setIsOpen(false);
    if (!notification.readAt) markAsRead(notification._id).catch(() => {});
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setIsOpen((open) => !open)}
        aria-label="الإشعارات"
        className="relative flex h-9 w-9 flex-none items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--paper)]"
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--bad)] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute end-0 top-11 z-50 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-[var(--line)] bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
            <p className="font-heading text-sm font-bold text-[var(--navy-950)]">الإشعارات</p>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead()}
                className="text-xs font-semibold text-[var(--navy-700)] hover:underline"
              >
                تعليم الكل كمقروء
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading && notifications.length === 0 ? (
              <p className="p-4 text-center text-sm text-[var(--ink-muted)]">...جارٍ التحميل</p>
            ) : notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-[var(--ink-muted)]">لا توجد إشعارات</p>
            ) : (
              notifications.map((notification) => (
                <Link
                  key={notification._id}
                  href={getNotificationHref(notification, user.role)}
                  onClick={() => handleItemClick(notification)}
                  className={`flex flex-col gap-1 border-b border-[var(--line)] px-4 py-3 last:border-0 ${
                    notification.readAt ? '' : 'bg-[var(--gold-100)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-bold text-[var(--ink)]">
                      {notification.title}
                    </p>
                    {!notification.readAt && (
                      <span className="mt-1 h-2 w-2 flex-none rounded-full bg-[var(--navy-700)]" />
                    )}
                  </div>
                  <p className="break-words text-sm text-[var(--ink-muted)]">{notification.body}</p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {formatRelativeTime(notification.createdAt)}
                  </p>
                </Link>
              ))
            )}
          </div>

          {hasMore && (
            <button
              onClick={() => loadMore()}
              className="w-full border-t border-[var(--line)] py-2 text-sm font-semibold text-[var(--navy-700)] hover:underline"
            >
              تحميل أكثر
            </button>
          )}
        </div>
      )}
    </div>
  );
}
