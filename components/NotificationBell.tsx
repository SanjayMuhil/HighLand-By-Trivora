'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Check } from '@phosphor-icons/react';
import { api, DemoNotificationRecord, subscribeDemoStoreChange } from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { useAuth } from './AuthProvider';

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DemoNotificationRecord[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = () => {
      api.notifications
        .listMy()
        .then((res) => {
          if (active) setItems(res.notifications);
        })
        .catch(() => {});
    };
    load();
    const unsub = subscribeDemoStoreChange(load);
    return () => {
      active = false;
      unsub();
    };
  }, [user]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  if (!user) return null;

  const unreadCount = items.filter((n) => !n.read).length;

  const handleMarkAllRead = async () => {
    await api.notifications.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleMarkOne = async (id: string) => {
    await api.notifications.markRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] inline-flex items-center justify-center text-[#1A1A1A] cursor-pointer"
      >
        <Bell weight="regular" className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FFC83D] text-[#1A1A1A] text-[10px] font-bold inline-flex items-center justify-center border border-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 mt-2 w-[300px] sm:w-[340px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#E5E7EB] shadow-xl z-50 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-[#1A1A1A]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-[#374151] hover:text-[#1A1A1A] inline-flex items-center gap-1 cursor-pointer"
              >
                <Check weight="regular" className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#F3F4F6]">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-xs text-center text-[#6B7280]">
                No notifications yet.
              </p>
            ) : (
              items.slice(0, 12).map((n) => {
                const adminOk = isAdminUser(user);
                const targetHref = n.bookingId
                  ? adminOk
                    ? `/admin/bookings/${n.bookingId}`
                    : `/dashboard/bookings/${n.bookingId}`
                  : adminOk
                  ? '/admin'
                  : '/dashboard';
                return (
                  <Link
                    key={n.id}
                    href={targetHref}
                    onClick={() => handleMarkOne(n.id)}
                    className={`block px-4 py-3 text-left hover:bg-[#FAFAFA] transition-colors ${
                      n.read ? 'bg-white' : 'bg-[#FFFDF5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#1A1A1A]">{n.title}</p>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[#FFC83D] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#374151] mt-0.5 leading-snug">{n.message}</p>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
