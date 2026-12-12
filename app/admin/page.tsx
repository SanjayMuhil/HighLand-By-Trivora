'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bed,
  ChartBar,
  DotsThreeOutline,
  DownloadSimple,
  Eye,
  Gear,
  PushPin,
  PushPinSlash,
  Receipt,
  SignOut,
  SpeakerHigh,
  SpeakerSlash,
  SquaresFour,
  Star,
  Ticket,
  Users,
  X,
} from '@phosphor-icons/react';
import { downloadCsv } from '@/lib/csvExport';
import { SITE_CONFIG } from '@/src/config';
import {
  api,
  AdminCustomerRow,
  AdminOverviewData,
  AdminReportRow,
  DemoAuditLogRecord,
  DemoBookingView,
  DemoCustomerRecord,
  DemoInvoiceView,
  DemoReviewRecord,
  DemoSettingsRecord,
  subscribeDemoStoreChange,
} from '@/src/lib/api';
import { roleDisplayLabel } from '@/src/lib/permissions';
import { formatInr } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { StatusChip } from '@/components/StatusChip';
import { useAdminAlarm } from '@/components/admin/AdminAlarmProvider';
import {
  AdminInvoicesTab,
  AdminReportsTab,
  AdminReviewsTab,
  AdminRoomsTab,
  AdminRoomWithBlocks,
  AdminSettingsTab,
} from '@/components/admin/AdminExtraTabs';
import { RoomBoard } from '@/components/admin/RoomBoard';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'customers'
  | 'rooms'
  | 'invoices'
  | 'reports'
  | 'reviews'
  | 'settings';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { soundEnabled, toggleSound, activeAlarms } = useAdminAlarm();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [railPinned, setRailPinned] = useState(false);
  const [railHovered, setRailHovered] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [bookings, setBookings] = useState<DemoBookingView[]>([]);
  const [bStatus, setBStatus] = useState('ALL');
  const [bQuery, setBQuery] = useState('');

  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [cQuery, setCQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerDrawerDetail, setCustomerDrawerDetail] = useState<{
    customer: DemoCustomerRecord;
    bookings: DemoBookingView[];
    invoices: DemoInvoiceView[];
  } | null>(null);

  const [rooms, setRooms] = useState<AdminRoomWithBlocks[]>([]);
  const [invoices, setInvoices] = useState<DemoInvoiceView[]>([]);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [reviews, setReviews] = useState<DemoReviewRecord[]>([]);
  const [settings, setSettings] = useState<DemoSettingsRecord | null>(null);
  const [allAccounts, setAllAccounts] = useState<DemoCustomerRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<DemoAuditLogRecord[]>([]);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const railExpanded = railPinned || railHovered;

  useEffect(() => {
    document.title = `Admin | ${SITE_CONFIG.hotelName}`;
  }, []);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [ov, bk, cu, rm, inv, rep, rev, st] = await Promise.all([
        api.admin.getOverview(),
        api.admin.listBookings(),
        api.admin.listCustomers(),
        api.admin.listRooms(),
        api.admin.listInvoices(),
        api.admin.getReports(),
        api.admin.listReviews(),
        api.admin.getSettings(),
      ]);
      setOverview(ov);
      setBookings(bk.bookings);
      setCustomers(cu.customers);
      setRooms(rm.rooms);
      setInvoices(inv.invoices);
      setReports(rep.monthly);
      setReviews(rev.reviews);
      setSettings(st.settings);

      if (user?.role === 'SUPER_ADMIN') {
        const acc = await api.admin.listAllAccounts();
        setAllAccounts(acc.accounts);
        setAuditLogs(acc.auditLogs);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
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
  }, [loadAll]);

  useEffect(() => {
    if (!selectedCustomerId) {
      const t = setTimeout(() => setCustomerDrawerDetail(null), 0);
      return () => clearTimeout(t);
    }
    let active = true;
    api.admin
      .getCustomerDetail(selectedCustomerId)
      .then((res) => {
        if (active) setCustomerDrawerDetail(res);
      })
      .catch(() => {
        if (active) setCustomerDrawerDetail(null);
      });
    return () => {
      active = false;
    };
  }, [selectedCustomerId]);

  const filteredBookings = bookings.filter((b) => {
    if (bStatus !== 'ALL' && b.status !== bStatus) return false;
    if (bQuery.trim()) {
      const q = bQuery.trim().toLowerCase();
      const hit =
        b.bookingCode.toLowerCase().includes(q) ||
        b.guestName.toLowerCase().includes(q) ||
        b.guestPhone.toLowerCase().includes(q) ||
        b.room.name.toLowerCase().includes(q) ||
        (b.assignedRoomNumber || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const filteredCustomers = customers.filter((c) => {
    if (!cQuery.trim()) return true;
    const q = cQuery.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q)
    );
  });

  const mainNavItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <SquaresFour weight="regular" className="w-5 h-5 shrink-0" /> },
    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: <Ticket weight="regular" className="w-5 h-5 shrink-0" /> },
    { id: 'customers', label: `Customers (${customers.length})`, icon: <Users weight="regular" className="w-5 h-5 shrink-0" /> },
    { id: 'rooms', label: 'Rooms & Rates', icon: <Bed weight="regular" className="w-5 h-5 shrink-0" /> },
    { id: 'invoices', label: `Invoices (${invoices.length})`, icon: <Receipt weight="regular" className="w-5 h-5 shrink-0" /> },
    { id: 'reports', label: 'Reports', icon: <ChartBar weight="regular" className="w-5 h-5 shrink-0" /> },
    { id: 'reviews', label: `Reviews (${reviews.length})`, icon: <Star weight="regular" className="w-5 h-5 shrink-0" /> },
  ];

  const handleSignOut = async () => {
    await logout();
    router.push('/');
  };

  if (!user) return null;

  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#FAFAFA] flex pb-20 md:pb-8">
      {/* Desktop WhatsApp-style Left Icon Rail */}
      <aside
        onMouseEnter={() => setRailHovered(true)}
        onMouseLeave={() => setRailHovered(false)}
        aria-label="Admin navigation rail"
        className={`hidden md:flex flex-col justify-between fixed left-0 top-[68px] bottom-0 z-30 bg-white border-r border-[#E5E7EB] transition-all duration-200 select-none ${
          railExpanded ? 'w-[240px] shadow-xl' : 'w-[72px]'
        }`}
      >
        <div className="p-3 space-y-1.5 overflow-y-auto">
          <div className="flex items-center justify-between px-2 py-2 border-b border-[#F3F4F6] mb-2">
            <Logo variant={railExpanded ? 'full' : 'mark'} size="xs" />
            {railExpanded && (
              <button
                type="button"
                onClick={() => setRailPinned((p) => !p)}
                aria-label={railPinned ? 'Unpin sidebar' : 'Pin sidebar open'}
                className="w-8 h-8 rounded-full hover:bg-[#F3F4F6] inline-flex items-center justify-center text-[#6B7280] cursor-pointer"
              >
                {railPinned ? <PushPinSlash weight="regular" className="w-4 h-4" /> : <PushPin weight="regular" className="w-4 h-4" />}
              </button>
            )}
          </div>

          {mainNavItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => setTab(item.id)}
                className={`w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFC83D] text-[#1A1A1A]'
                    : 'text-[#374151] hover:bg-[#F3F4F6]'
                }`}
              >
                {item.icon}
                {railExpanded && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Bottom pinned Settings + Avatar + Sign out */}
        <div className="p-3 border-t border-[#E5E7EB] space-y-1.5 bg-white">
          <button
            type="button"
            title="Settings"
            onClick={() => setTab('settings')}
            className={`w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'settings'
                ? 'bg-[#FFC83D] text-[#1A1A1A]'
                : 'text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            <Gear weight="regular" className="w-5 h-5 shrink-0" />
            {railExpanded && <span className="truncate">Settings{isSuperAdmin ? ' & Roles' : ''}</span>}
          </button>

          <div className="px-2.5 py-2 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#168A4A] text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </span>
            {railExpanded && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#1A1A1A] truncate">{user.name}</p>
                <p className="text-[10px] font-semibold uppercase text-[#168A4A]">
                  {roleDisplayLabel(user.role)}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            title="Sign out"
            onClick={handleSignOut}
            className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <SignOut weight="regular" className="w-5 h-5 shrink-0" />
            {railExpanded && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div
        className={`flex-1 min-w-0 transition-all duration-200 ${
          railPinned ? 'md:ml-[240px]' : 'md:ml-[72px]'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Header Action Bar with Alarm Sound Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-[18px] border border-[#E5E7EB] px-4 sm:px-5 py-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#168A4A]">
                {SITE_CONFIG.propertyName} • {roleDisplayLabel(user.role)}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1A1A1A] capitalize">{tab}</h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant={soundEnabled ? 'primary' : 'secondary'}
                size="sm"
                onClick={toggleSound}
              >
                {soundEnabled ? (
                  <>
                    <SpeakerHigh weight="regular" className="w-4 h-4" />
                    Alarm sound on
                  </>
                ) : (
                  <>
                    <SpeakerSlash weight="regular" className="w-4 h-4" />
                    Enable alarm sound
                  </>
                )}
              </Button>
              {activeAlarms.length > 0 && (
                <span className="rounded-full bg-[#FEE2E2] text-[#B91C1C] px-3 py-1 text-xs font-bold">
                  {activeAlarms.length} Overdue
                </span>
              )}
              <Button variant="secondary" size="sm" onClick={loadAll}>
                Refresh
              </Button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-12 text-center text-sm text-[#6B7280]">
              Loading admin workspace...
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW (ONLY Metrics + 5-box Room Board + Recent Bookings) */}
              {tab === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4">
                      <p className="text-xs text-[#6B7280]">Room occupancy now</p>
                      <p className="text-2xl font-bold text-[#1A1A1A] mt-1">{overview.metrics.occupancyPct}%</p>
                      <p className="text-[11px] text-[#168A4A] mt-0.5">
                        {overview.metrics.bookedUnitsToday} of {overview.metrics.totalInventory} occupied
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4">
                      <p className="text-xs text-[#6B7280]">Pending UPI proofs</p>
                      <p className="text-2xl font-bold text-[#B45309] mt-1">
                        {overview.metrics.pendingPaymentReviewsCount}
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">Awaiting confirmation</p>
                    </div>
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4">
                      <p className="text-xs text-[#6B7280]">Today check-ins / outs</p>
                      <p className="text-2xl font-bold text-[#1A1A1A] mt-1">
                        {overview.metrics.todayCheckInsCount} / {overview.metrics.todayCheckOutsCount}
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">IST today</p>
                    </div>
                    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4">
                      <p className="text-xs text-[#6B7280]">Monthly GST revenue</p>
                      <p className="text-2xl font-bold text-[#168A4A] mt-1">
                        {formatInr(overview.metrics.monthRevenueInr)}
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">
                        {overview.metrics.monthBookingsCount} bookings this month
                      </p>
                    </div>
                  </div>

                  {/* 5-Box Live Room Board */}
                  <RoomBoard board={overview.roomBoard} onReload={loadAll} />

                  {/* Recent Bookings */}
                  <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-[#1A1A1A]">Recent bookings</h2>
                      <Button variant="secondary" size="sm" onClick={() => setTab('bookings')}>
                        View all bookings
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {overview.recentBookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl border border-[#E5E7EB] p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#1A1A1A]">{b.bookingCode}</span>
                              <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-bold text-[#1A1A1A]">
                                #{b.assignedRoomNumber || b.room.roomNumber}
                              </span>
                              <StatusChip status={b.status} />
                            </div>
                            <p className="text-sm font-semibold text-[#1A1A1A]">
                              {b.guestName} — {b.room.name}
                            </p>
                            <p className="text-xs text-[#6B7280]">
                              {b.checkInDate} → {b.checkOutDate} • {formatInr(b.totalInr)}
                            </p>
                          </div>
                          <Link
                            href={`/admin/bookings/${b.id}`}
                            className="btn-secondary-outline px-4 min-h-[44px] text-xs font-bold inline-flex items-center"
                          >
                            Review &amp; Manage
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: BOOKINGS */}
              {tab === 'bookings' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-3 items-center justify-between">
                    <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                      <input
                        suppressHydrationWarning
                        type="search"
                        value={bQuery}
                        onChange={(e) => setBQuery(e.target.value)}
                        placeholder="Search code, guest, room #..."
                        className="min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white flex-1 sm:w-64"
                      />
                      <select
                        suppressHydrationWarning
                        value={bStatus}
                        onChange={(e) => setBStatus(e.target.value)}
                        aria-label="Filter bookings by status"
                        className="min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white"
                      >
                        <option value="ALL">All statuses</option>
                        <option value="PAYMENT_SUBMITTED">PAYMENT_SUBMITTED</option>
                        <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="PAYMENT_REJECTED">PAYMENT_REJECTED</option>
                        <option value="CHECKED_IN">CHECKED_IN</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        downloadCsv(
                          'highland-bookings.csv',
                          ['Code', 'Room #', 'Room Name', 'Guest', 'Check-in', 'Check-out', 'Total INR', 'Paid INR', 'Status'],
                          filteredBookings.map((b) => [
                            b.bookingCode,
                            b.assignedRoomNumber || b.room.roomNumber,
                            b.room.name,
                            b.guestName,
                            b.checkInDate,
                            b.checkOutDate,
                            b.totalInr,
                            b.amountPaidInr,
                            b.status,
                          ])
                        )
                      }
                    >
                      <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
                    </Button>
                  </div>

                  <div className="hidden md:block rounded-[20px] border border-[#E5E7EB] bg-white p-4 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                          <th className="py-2 pr-3">Booking ID</th>
                          <th className="py-2 pr-3">Room #</th>
                          <th className="py-2 pr-3">Guest</th>
                          <th className="py-2 pr-3">Room</th>
                          <th className="py-2 pr-3">Dates</th>
                          <th className="py-2 pr-3">Total / Paid</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {filteredBookings.map((b) => (
                          <tr key={b.id}>
                            <td className="py-3 pr-3 font-mono font-bold">{b.bookingCode}</td>
                            <td className="py-3 pr-3 font-bold">#{b.assignedRoomNumber || b.room.roomNumber}</td>
                            <td className="py-3 pr-3">
                              <p className="font-semibold text-[#1A1A1A]">{b.guestName}</p>
                              <p className="text-xs text-[#6B7280]">{b.guestPhone}</p>
                            </td>
                            <td className="py-3 pr-3">{b.room.name}</td>
                            <td className="py-3 pr-3">
                              {b.checkInDate} → {b.checkOutDate}
                            </td>
                            <td className="py-3 pr-3 font-bold text-[#168A4A]">
                              {formatInr(b.totalInr)}
                              <span className="block text-[11px] font-normal text-[#6B7280]">
                                Paid: {formatInr(b.amountPaidInr)}
                              </span>
                            </td>
                            <td className="py-3 pr-3">
                              <StatusChip status={b.status} />
                            </td>
                            <td className="py-3">
                              <Link
                                href={`/admin/bookings/${b.id}`}
                                className="btn-primary-yellow px-3 py-1.5 text-xs inline-flex items-center"
                              >
                                Manage
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden space-y-3">
                    {filteredBookings.map((b) => (
                      <article key={b.id} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-2">
                        <div className="flex justify-between gap-2">
                          <span className="font-mono text-xs font-bold">
                            {b.bookingCode} (#{b.assignedRoomNumber || b.room.roomNumber})
                          </span>
                          <StatusChip status={b.status} />
                        </div>
                        <p className="text-sm font-bold text-[#1A1A1A]">
                          {b.guestName} — {b.room.name}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {b.checkInDate} → {b.checkOutDate}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-sm font-bold text-[#168A4A]">{formatInr(b.totalInr)}</span>
                          <Link href={`/admin/bookings/${b.id}`} className="btn-primary-yellow px-4 py-1.5 text-xs">
                            Manage
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: CUSTOMERS (Names-only list + View Drawer) */}
              {tab === 'customers' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-3 items-center justify-between">
                    <input
                      suppressHydrationWarning
                      type="search"
                      value={cQuery}
                      onChange={(e) => setCQuery(e.target.value)}
                      placeholder="Search customers by name..."
                      className="min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-xs sm:text-sm bg-white w-full sm:w-72"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        downloadCsv(
                          'highland-customers.csv',
                          ['Name', 'Email', 'Phone', 'Total Bookings', 'Total Spent INR', 'Last Stay'],
                          customers.map((c) => [
                            c.name,
                            c.email,
                            c.phone || '',
                            c.totalBookings,
                            c.totalSpentInr,
                            c.lastStayDate || '',
                          ])
                        )
                      }
                    >
                      <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
                    </Button>
                  </div>

                  <div className="rounded-[20px] border border-[#E5E7EB] bg-white divide-y divide-[#F3F4F6]">
                    {filteredCustomers.map((c) => (
                      <div
                        key={c.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-3"
                      >
                        <span className="text-sm sm:text-base font-bold text-[#1A1A1A]">{c.name}</span>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedCustomerId(c.id)}
                        >
                          <Eye weight="regular" className="w-4 h-4" /> View
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: ROOMS & RATES */}
              {tab === 'rooms' && <AdminRoomsTab rooms={rooms} onReload={loadAll} />}

              {/* TAB 5: INVOICES (Paginated) */}
              {tab === 'invoices' && <AdminInvoicesTab invoices={invoices} />}

              {/* TAB 6: REPORTS */}
              {tab === 'reports' && <AdminReportsTab rows={reports} />}

              {/* TAB 7: REVIEWS */}
              {tab === 'reviews' && <AdminReviewsTab reviews={reviews} onReload={loadAll} />}

              {/* TAB 8: SETTINGS (+ Super Admin Users/Roles/Matrix/Audit/Reset) */}
              {tab === 'settings' && settings && (
                <AdminSettingsTab
                  initial={settings}
                  isSuperAdmin={isSuperAdmin}
                  accounts={allAccounts}
                  auditLogs={auditLogs}
                  onSaved={loadAll}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Customer Detail Slide-Over Drawer */}
      {selectedCustomerId && customerDrawerDetail && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex justify-end"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedCustomerId(null)}
        >
          <div
            className="w-full max-w-lg h-full bg-white shadow-2xl border-l border-[#E5E7EB] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-[#6B7280]">Customer Profile</p>
                <h2 className="text-xl font-bold text-[#1A1A1A]">
                  {customerDrawerDetail.customer.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                aria-label="Close customer drawer"
                className="w-11 h-11 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X weight="regular" className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] p-4 space-y-1.5 text-sm">
              <p><strong>Email:</strong> {customerDrawerDetail.customer.email}</p>
              <p><strong>Phone:</strong> {customerDrawerDetail.customer.phone || '—'}</p>
              <p><strong>Address:</strong> {customerDrawerDetail.customer.address || '—'}</p>
              <p><strong>GSTIN:</strong> {customerDrawerDetail.customer.gstNumber || '—'}</p>
              <p><strong>Bookings:</strong> {customerDrawerDetail.bookings.length}</p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase text-[#6B7280]">Stay History</h3>
              {customerDrawerDetail.bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-xl border border-[#E5E7EB] p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1A1A1A]">
                      {bk.bookingCode} • #{bk.assignedRoomNumber || bk.room.roomNumber} {bk.room.name}
                    </p>
                    <p className="text-[#6B7280]">
                      {bk.checkInDate} → {bk.checkOutDate} • {formatInr(bk.totalInr)}
                    </p>
                  </div>
                  <Link
                    href={`/admin/bookings/${bk.id}`}
                    className="btn-secondary-outline px-3 py-1.5 text-xs font-bold shrink-0"
                  >
                    Open
                  </Link>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href={`/admin/customers/${customerDrawerDetail.customer.id}`}
                className="btn-primary-yellow w-full min-h-[44px] inline-flex items-center justify-center text-sm"
              >
                Edit Profile &amp; Full Invoices
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Nav Bar + "More" Sheet */}
      <nav
        aria-label="Admin mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {[
          { id: 'overview', label: 'Overview', icon: SquaresFour },
          { id: 'bookings', label: 'Bookings', icon: Ticket },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'rooms', label: 'Rooms', icon: Bed },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as AdminTab);
                setMobileMoreOpen(false);
              }}
              className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center text-[11px] font-semibold cursor-pointer ${
                active ? 'bg-[#FFF8E1] text-[#1A1A1A]' : 'text-[#6B7280]'
              }`}
            >
              <Icon weight={active ? 'fill' : 'regular'} className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center text-[11px] font-semibold cursor-pointer ${
            ['invoices', 'reports', 'reviews', 'settings'].includes(tab)
              ? 'bg-[#FFF8E1] text-[#1A1A1A]'
              : 'text-[#6B7280]'
          }`}
        >
          <DotsThreeOutline weight="regular" className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-[75] bg-black/50 flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-[24px] p-5 pb-8 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#F3F4F6]">
              <span className="font-bold text-[#1A1A1A]">More Admin Sections</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center"
              >
                <X weight="regular" className="w-4 h-4" />
              </button>
            </div>
            {(
              [
                { id: 'invoices', label: 'Invoices' },
                { id: 'reports', label: 'Reports' },
                { id: 'reviews', label: 'Reviews' },
                { id: 'settings', label: isSuperAdmin ? 'Settings, Roles & Users' : 'Settings' },
              ] as const
            ).map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => {
                  setTab(it.id);
                  setMobileMoreOpen(false);
                }}
                className="w-full min-h-[46px] px-4 rounded-xl text-left text-sm font-semibold hover:bg-[#FAFAFA] flex items-center justify-between"
              >
                <span>{it.label}</span>
              </button>
            ))}
            <Button variant="secondary" onClick={handleSignOut} className="w-full mt-2">
              <SignOut weight="regular" className="w-4 h-4" />
              Sign out
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
