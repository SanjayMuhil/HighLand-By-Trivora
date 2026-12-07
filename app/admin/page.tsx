'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bed,
  CalendarCheck,
  ChartBar,
  DownloadSimple,
  Gear,
  House,
  List,
  Receipt,
  Users,
  X,
} from '@phosphor-icons/react';
import { downloadCsv } from '@/lib/csvExport';
import { SITE_CONFIG } from '@/src/config';
import {
  AdminCustomerRow,
  AdminOverviewData,
  AdminReportRow,
  api,
  DemoBookingView,
  DemoInvoiceView,
  DemoReviewRecord,
  DemoSettingsRecord,
  subscribeDemoStoreChange,
} from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/Logo';
import { StatusChip } from '@/components/StatusChip';
import {
  AdminInvoicesTab,
  AdminReportsTab,
  AdminRoomsTab,
  AdminRoomWithBlocks,
  AdminSettingsTab,
} from '@/components/admin/AdminExtraTabs';

type AdminTab = 'overview' | 'bookings' | 'customers' | 'rooms' | 'invoices' | 'reports' | 'settings';

function AdminDashboardContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const initialTab = (sp.get('tab') as AdminTab) || 'overview';
  const [tab, setTab] = useState<AdminTab>(
    ['overview', 'bookings', 'customers', 'rooms', 'invoices', 'reports', 'settings'].includes(initialTab)
      ? initialTab
      : 'overview'
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [bookings, setBookings] = useState<DemoBookingView[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [rooms, setRooms] = useState<AdminRoomWithBlocks[]>([]);
  const [reviews, setReviews] = useState<DemoReviewRecord[]>([]);
  const [invoices, setInvoices] = useState<DemoInvoiceView[]>([]);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [settings, setSettings] = useState<DemoSettingsRecord | null>(null);

  const [bQuery, setBQuery] = useState('');
  const [bStatus, setBStatus] = useState('');
  const [bRoomId, setBRoomId] = useState('');
  const [cQuery, setCQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Admin dashboard | ${SITE_CONFIG.hotelName}`;
  }, []);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [ov, bk, cu, rm, rv, inv, rep, st] = await Promise.all([
        api.admin.getOverview(),
        api.admin.listBookings({
          status: bStatus || undefined,
          q: bQuery || undefined,
        }),
        api.admin.listCustomers(cQuery),
        api.admin.listRooms(),
        api.admin.listReviews(),
        api.admin.listInvoices(),
        api.admin.getReports(),
        api.admin.getSettings(),
      ]);

      setOverview(ov);
      setBookings(
        bRoomId ? bk.bookings.filter((b) => b.roomId === bRoomId) : bk.bookings
      );
      setCustomers(cu.customers);
      setRooms(rm.rooms);
      setReviews(rv.reviews);
      setInvoices(inv.invoices);
      setReports(rep.monthly);
      setSettings(st.settings);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [bQuery, bStatus, bRoomId, cQuery]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/signin?redirect=/admin');
      return;
    }
    if (!authLoading && user && !isAdminUser(user)) {
      router.replace('/dashboard');
      return;
    }
    if (isAdminUser(user)) {
      const t = setTimeout(() => {
        void loadAll();
      }, 0);
      const unsub = subscribeDemoStoreChange(() => {
        void loadAll();
      });
      return () => {
        clearTimeout(t);
        unsub();
      };
    }
  }, [authLoading, user, router, loadAll]);

  if (authLoading || !user || !isAdminUser(user)) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
        Checking admin authorization...
      </div>
    );
  }

  const navItems: Array<{ key: AdminTab; label: string; icon: typeof House }> = [
    { key: 'overview', label: 'Overview', icon: House },
    { key: 'bookings', label: 'Bookings', icon: CalendarCheck },
    { key: 'customers', label: 'Customers', icon: Users },
    { key: 'rooms', label: 'Rooms & Rates', icon: Bed },
    { key: 'invoices', label: 'Invoices', icon: Receipt },
    { key: 'reports', label: 'Reports', icon: ChartBar },
    { key: 'settings', label: 'Settings', icon: Gear },
  ];

  const renderSidebarButtons = (closeMobile?: boolean) =>
    navItems.map((item) => {
      const Icon = item.icon;
      const active = tab === item.key;
      return (
        <button
          key={item.key}
          type="button"
          onClick={() => {
            setTab(item.key);
            if (closeMobile) setDrawerOpen(false);
          }}
          className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${
            active ? 'bg-[#FFC83D] text-[#1A1A1A]' : 'text-[#374151] hover:bg-[#F9FAFB]'
          }`}
        >
          <Icon weight="regular" className="w-4 h-4 shrink-0" />
          <span>{item.label}</span>
        </button>
      );
    });

  const metrics = overview?.metrics;
  const recentBookings = overview?.recentBookings || [];

  return (
    <div className="max-w-[1320px] mx-auto px-4 md:px-6 py-6 pb-16">
      {/* Mobile Header + Drawer Toggle */}
      <div className="lg:hidden flex items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs font-bold uppercase text-[#168A4A]">Admin Dashboard</p>
          <p className="text-lg font-bold text-[#1A1A1A]">
            {navItems.find((n) => n.key === tab)?.label}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <List weight="regular" className="w-4 h-4" />
          Menu
        </button>
      </div>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-64 bg-white h-full p-4 space-y-2 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <Logo size="xs" showSubtitleOnMobile />
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X weight="regular" className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarButtons(true)}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 rounded-[20px] border border-[#E5E7EB] bg-white p-4 space-y-1.5 sticky top-24">
          <div className="px-3 py-2 border-b border-[#E5E7EB] mb-2 space-y-2">
            <Logo size="xs" showSubtitleOnMobile />
            <div>
              <p className="text-xs font-bold uppercase text-[#168A4A]">HIGH GUESTHOUSE Admin</p>
              <p className="text-xs text-[#6B7280] truncate">{user.email}</p>
            </div>
          </div>
          {renderSidebarButtons(false)}
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-[20px] border border-[#E5E7EB] p-10 text-center text-sm text-[#6B7280]">
              Loading admin console...
            </div>
          ) : (
            <>
              {tab === 'overview' && metrics && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4">
                      <p className="text-xs text-[#6B7280]">Today Check-ins / Check-outs</p>
                      <p className="text-2xl font-bold text-[#1A1A1A] mt-1">
                        {metrics.todayCheckInsCount} / {metrics.todayCheckOutsCount}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[#FDE68A] bg-[#FFF8E1] p-4">
                      <p className="text-xs text-[#92400E] font-semibold">Pending Payment Reviews</p>
                      <p className="text-2xl font-bold text-[#1A1A1A] mt-1">
                        {metrics.pendingPaymentReviewsCount}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 col-span-2 sm:col-span-1">
                      <p className="text-xs text-[#6B7280]">Bookings This Month</p>
                      <p className="text-2xl font-bold text-[#1A1A1A] mt-1">
                        {metrics.monthBookingsCount}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 col-span-2">
                      <p className="text-xs text-[#6B7280]">Confirmed Revenue This Month</p>
                      <p className="text-2xl font-bold text-[#168A4A] mt-1">
                        {formatInr(metrics.monthRevenueInr)}
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-1">
                        Taxable {formatInrExact(metrics.monthTaxablePaise / 100)} • CGST{' '}
                        {formatInrExact(metrics.monthGstPaise / 200)} • SGST{' '}
                        {formatInrExact(metrics.monthGstPaise / 200)}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 col-span-2 sm:col-span-1">
                      <p className="text-xs text-[#6B7280]">Tonight Occupancy</p>
                      <p className="text-2xl font-bold text-[#1A1A1A] mt-1">{metrics.occupancyPct}%</p>
                      <p className="text-[11px] text-[#6B7280]">
                        {metrics.bookedUnitsToday}/{metrics.totalInventory} rooms occupied
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1A1A1A]">Recent Bookings</h2>
                      <button
                        type="button"
                        onClick={() => setTab('bookings')}
                        className="text-xs underline font-semibold cursor-pointer"
                      >
                        Manage all
                      </button>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                            <th className="py-2 pr-3">Booking ID</th>
                            <th className="py-2 pr-3">Guest</th>
                            <th className="py-2 pr-3">Room</th>
                            <th className="py-2 pr-3">Total</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F3F4F6]">
                          {recentBookings.map((b) => (
                            <tr key={b.id}>
                              <td className="py-2.5 pr-3 font-mono font-bold">{b.bookingCode}</td>
                              <td className="py-2.5 pr-3">{b.guestName}</td>
                              <td className="py-2.5 pr-3">{b.room.name}</td>
                              <td className="py-2.5 pr-3 font-semibold text-[#168A4A]">{formatInr(b.totalInr)}</td>
                              <td className="py-2.5 pr-3"><StatusChip status={b.status} /></td>
                              <td className="py-2.5">
                                <Link href={`/admin/bookings/${b.id}`} className="underline font-semibold text-[#1A1A1A]">
                                  Review
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Stacked Cards */}
                    <div className="md:hidden space-y-2.5">
                      {recentBookings.map((b) => (
                        <div key={b.id} className="rounded-xl border border-[#E5E7EB] p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#1A1A1A]">{b.bookingCode}</span>
                            <StatusChip status={b.status} />
                          </div>
                          <p className="text-sm font-semibold text-[#1A1A1A]">
                            {b.guestName} • {b.room.name}
                          </p>
                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="font-bold text-[#168A4A]">{formatInr(b.totalInr)}</span>
                            <Link href={`/admin/bookings/${b.id}`} className="btn-secondary-outline px-3 py-1.5 text-xs">
                              Review
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'bookings' && (
                <div className="space-y-4">
                  <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      suppressHydrationWarning
                      type="search"
                      value={bQuery}
                      onChange={(e) => setBQuery(e.target.value)}
                      placeholder="Booking ID, guest, UTR, phone..."
                      className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm"
                    />
                    <select
                      suppressHydrationWarning
                      value={bStatus}
                      onChange={(e) => setBStatus(e.target.value)}
                      aria-label="Filter bookings by status"
                      className="min-h-[42px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs sm:text-sm"
                    >
                      <option value="">All statuses</option>
                      {[
                        'PENDING_PAYMENT',
                        'PAYMENT_SUBMITTED',
                        'CONFIRMED',
                        'PAYMENT_REJECTED',
                        'CHECKED_IN',
                        'COMPLETED',
                        'CANCELLED',
                        'EXPIRED',
                      ].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <select
                      suppressHydrationWarning
                      value={bRoomId}
                      onChange={(e) => setBRoomId(e.target.value)}
                      aria-label="Filter bookings by room"
                      className="min-h-[42px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs sm:text-sm"
                    >
                      <option value="">All rooms</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block rounded-[20px] border border-[#E5E7EB] bg-white p-4 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                          <th className="py-2 pr-3">Booking ID</th>
                          <th className="py-2 pr-3">Guest</th>
                          <th className="py-2 pr-3">Room &amp; Plan</th>
                          <th className="py-2 pr-3">Dates</th>
                          <th className="py-2 pr-3">Total</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {bookings.map((b) => (
                          <tr key={b.id}>
                            <td className="py-3 pr-3 font-mono font-bold">{b.bookingCode}</td>
                            <td className="py-3 pr-3">
                              <p className="font-semibold text-[#1A1A1A]">{b.guestName}</p>
                              <p className="text-xs text-[#6B7280]">{b.guestPhone}</p>
                            </td>
                            <td className="py-3 pr-3">
                              <p>{b.room.name}</p>
                              <p className="text-xs text-[#6B7280]">{b.ratePlan.name}</p>
                            </td>
                            <td className="py-3 pr-3">{b.checkInDate} → {b.checkOutDate}</td>
                            <td className="py-3 pr-3 font-bold text-[#168A4A]">{formatInr(b.totalInr)}</td>
                            <td className="py-3 pr-3"><StatusChip status={b.status} /></td>
                            <td className="py-3">
                              <Link href={`/admin/bookings/${b.id}`} className="btn-secondary-outline px-3 py-1.5 text-xs inline-flex">
                                Open
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Cards */}
                  <div className="md:hidden space-y-3">
                    {bookings.map((b) => (
                      <article key={b.id} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#1A1A1A]">{b.bookingCode}</span>
                          <StatusChip status={b.status} />
                        </div>
                        <p className="text-sm font-bold text-[#1A1A1A]">{b.guestName}</p>
                        <p className="text-xs text-[#374151]">
                          {b.room.name} ({b.ratePlan.name}) • {b.checkInDate} → {b.checkOutDate}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-sm font-bold text-[#168A4A]">{formatInr(b.totalInr)}</span>
                          <Link href={`/admin/bookings/${b.id}`} className="btn-primary-yellow px-4 py-2 text-xs">
                            Manage
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'customers' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      suppressHydrationWarning
                      type="search"
                      value={cQuery}
                      onChange={(e) => setCQuery(e.target.value)}
                      placeholder="Search customers..."
                      className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white w-full sm:w-64"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsv(
                          'high-guesthouse-customers.csv',
                          ['Name', 'Email', 'Phone', 'Total Bookings', 'Total Spent INR', 'Demo'],
                          customers.map((c) => [
                            c.name,
                            c.email,
                            c.phone || '',
                            c.totalBookings,
                            c.totalSpentInr,
                            c.isDemo ? 'Yes' : 'No',
                          ])
                        )
                      }
                      className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
                    </button>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block rounded-[20px] border border-[#E5E7EB] bg-white p-4 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                          <th className="py-2 pr-3">Name</th>
                          <th className="py-2 pr-3">Email &amp; Phone</th>
                          <th className="py-2 pr-3">Bookings</th>
                          <th className="py-2 pr-3">Total Spent</th>
                          <th className="py-2">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {customers.map((c) => (
                          <tr key={c.id}>
                            <td className="py-3 pr-3 font-semibold text-[#1A1A1A]">
                              {c.name}
                              {c.isDemo && (
                                <span className="ml-2 rounded-full bg-[#FFF8E1] px-2 py-0.5 text-[10px] text-[#92400E]">
                                  Demo
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              <p>{c.email}</p>
                              <p className="text-xs text-[#6B7280]">{c.phone || '-'}</p>
                            </td>
                            <td className="py-3 pr-3">{c.totalBookings}</td>
                            <td className="py-3 pr-3 font-bold text-[#168A4A]">{formatInr(c.totalSpentInr)}</td>
                            <td className="py-3">
                              <Link href={`/admin/customers/${c.id}`} className="underline font-semibold text-[#1A1A1A]">
                                View
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Cards */}
                  <div className="md:hidden space-y-3">
                    {customers.map((c) => (
                      <article key={c.id} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1A1A1A]">{c.name}</span>
                          {c.isDemo && (
                            <span className="rounded-full bg-[#FFF8E1] px-2.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                              Demo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#374151]">{c.email}</p>
                        <p className="text-xs text-[#6B7280]">{c.phone || '-'}</p>
                        <div className="flex items-center justify-between pt-1 text-xs">
                          <span>
                            {c.totalBookings} bookings •{' '}
                            <strong className="text-[#168A4A]">{formatInr(c.totalSpentInr)}</strong>
                          </span>
                          <Link href={`/admin/customers/${c.id}`} className="btn-secondary-outline px-3 py-1.5 text-xs">
                            View history
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'rooms' && <AdminRoomsTab rooms={rooms} reviews={reviews} onReload={loadAll} />}
              {tab === 'invoices' && <AdminInvoicesTab invoices={invoices} />}
              {tab === 'reports' && <AdminReportsTab rows={reports} />}
              {tab === 'settings' && settings && <AdminSettingsTab initial={settings} onSaved={loadAll} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
          Loading admin console...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
