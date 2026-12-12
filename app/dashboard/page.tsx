'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CalendarCheck,
  CheckCircle,
  Heart,
  House,
  Phone,
  Printer,
  Receipt,
  UploadSimple,
  User,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { DEFAULT_FALLBACK_IMAGE } from '@/src/data/images';
import { TOP_ROOM_CARDS, TopRoomCardItem } from '@/src/data/rooms';
import { api, DemoBookingView, DemoInvoiceView, subscribeDemoStoreChange } from '@/src/lib/api';
import { getDefaultRouteForRole } from '@/src/lib/permissions';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/Logo';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';
import { RoomCard } from '@/components/RoomCard';
import { SafeImage } from '@/components/SafeImage';
import { StatusChip } from '@/components/StatusChip';

type DashboardTab = 'overview' | 'bookings' | 'saved' | 'profile' | 'invoices';

function DashboardContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, loading: authLoading, setUser, refreshUser } = useAuth();

  const initialTab = (sp.get('tab') as DashboardTab) || 'overview';
  const [tab, setTab] = useState<DashboardTab>(
    ['overview', 'bookings', 'saved', 'profile', 'invoices'].includes(initialTab) ? initialTab : 'overview'
  );

  const [bookings, setBookings] = useState<DemoBookingView[]>([]);
  const [invoices, setInvoices] = useState<DemoInvoiceView[]>([]);
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [gstNumber, setGstNumber] = useState<string | null>(null);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const effectiveName = name ?? user?.name ?? '';
  const effectivePhone = phone ?? user?.phone ?? '';
  const effectiveAddress = address ?? user?.address ?? '';
  const effectiveGstNumber = gstNumber ?? user?.gstNumber ?? '';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    const titleMap: Record<DashboardTab, string> = {
      overview: 'Dashboard',
      bookings: 'My bookings',
      saved: 'Saved stays',
      profile: 'Profile',
      invoices: 'Invoices',
    };
    document.title = `${titleMap[tab]} | ${SITE_CONFIG.hotelName}`;
  }, [tab]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/signin?redirect=/dashboard');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [authLoading, user, router]);

  const loadData = useCallback(async () => {
    try {
      const [bRes, iRes, sRes] = await Promise.all([
        api.bookings.listMy(),
        api.invoices.listMy(),
        api.saved.list(),
      ]);
      setBookings(bRes.bookings || []);
      setInvoices(iRes.invoices || []);
      setSavedSlugs(sRes.slugs || []);
    } catch {
      // ignore
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    const unsub = subscribeDemoStoreChange(() => {
      void loadData();
    });
    return () => {
      clearTimeout(t);
      unsub();
    };
  }, [user, loadData]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {
      CONFIRMED: 0,
      PAYMENT_SUBMITTED: 0,
      PENDING_PAYMENT: 0,
      PAYMENT_REJECTED: 0,
    };
    for (const b of bookings) {
      map[b.status] = (map[b.status] || 0) + 1;
    }
    return map;
  }, [bookings]);

  const nextStay = useMemo(
    () =>
      bookings.find((b) =>
        ['CONFIRMED', 'PAYMENT_SUBMITTED', 'PENDING_PAYMENT', 'PAYMENT_REJECTED', 'CHECKED_IN'].includes(b.status)
      ) || null,
    [bookings]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const res = await api.auth.updateProfile({
        name: effectiveName.trim(),
        phone: effectivePhone.trim() || null,
        address: effectiveAddress.trim() || null,
        gstNumber: effectiveGstNumber.trim() || null,
      });
      setUser(res.user);
      await refreshUser();
      setProfileMsg('Profile saved.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    setSavingPw(true);
    try {
      const res = await api.auth.changePassword({ currentPassword, newPassword });
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setSavingPw(false);
    }
  };

  if (authLoading || !user || user.role !== 'CUSTOMER') {
    return (
      <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
        {authLoading ? 'Loading dashboard...' : 'Redirecting...'}
      </div>
    );
  }

  const savedRoomItems = savedSlugs
    .map((s) => TOP_ROOM_CARDS.find((r) => r.slug === s || r.roomId === s))
    .filter((x): x is TopRoomCardItem => Boolean(x));

  const navItems: Array<{ key: DashboardTab; label: string; icon: typeof House }> = [
    { key: 'overview', label: 'Overview', icon: House },
    { key: 'bookings', label: 'My Bookings', icon: CalendarCheck },
    { key: 'saved', label: `Saved (${savedRoomItems.length})`, icon: Heart },
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'invoices', label: 'Invoices', icon: Receipt },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 pb-28 md:pb-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Desktop Left Sidebar */}
        <aside className="hidden md:block md:col-span-3 rounded-[20px] border border-[#E5E7EB] bg-white p-4 space-y-2 sticky top-24">
          <div className="px-3 py-2 border-b border-[#E5E7EB] mb-2 space-y-2">
            <Logo size="xs" showSubtitleOnMobile />
            <div className="pt-1">
              <p className="text-sm font-bold text-[#1A1A1A] truncate">{user?.name}</p>
              <p className="text-xs text-[#6B7280] truncate">{user?.email}</p>
            </div>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${
                  active ? 'bg-[#FFC83D] text-[#1A1A1A]' : 'text-[#374151] hover:bg-[#F9FAFB]'
                }`}
              >
                <Icon weight="regular" className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Panel */}
        <div className="md:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-[20px] bg-[#FFF8E1] border border-[#E6C79C] p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#1A1A1A]">
                    Welcome, {user?.name.split(' ')[0]}
                  </h1>
                  <p className="text-sm text-[#374151] mt-1">
                    Manage your stays at {SITE_CONFIG.propertyName}, Mankulam, Munnar.
                  </p>
                </div>
                <Link
                  href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
                  className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center"
                >
                  Book a room
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Bookings', val: bookings.length },
                  { label: 'Confirmed', val: statusCounts.CONFIRMED || 0 },
                  { label: 'Under Review', val: statusCounts.PAYMENT_SUBMITTED || 0 },
                  {
                    label: 'Pending / Action',
                    val: (statusCounts.PENDING_PAYMENT || 0) + (statusCounts.PAYMENT_REJECTED || 0),
                  },
                ].map((c) => (
                  <div key={c.label} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4">
                    <p className="text-xs text-[#6B7280]">{c.label}</p>
                    <p className="text-2xl font-bold text-[#1A1A1A] mt-1">{c.val}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#1A1A1A]">Next upcoming stay</h2>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="text-xs font-semibold underline text-[#374151] cursor-pointer"
                  >
                    View all bookings
                  </button>
                </div>

                {loadingData ? (
                  <p className="text-sm text-[#6B7280]">Loading upcoming stay...</p>
                ) : !nextStay ? (
                  <div className="text-sm text-[#6B7280] space-y-2">
                    <p>You have no upcoming stays yet.</p>
                    <Link
                      href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
                      className="btn-primary-yellow px-5 py-2 text-xs inline-flex items-center"
                    >
                      Explore HIGHLAND rooms
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E6C79C] bg-[#FAFAFA] p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1A1A1A]">
                          {nextStay.bookingCode}
                        </span>
                        <StatusChip status={nextStay.status} />
                      </div>
                      <p className="text-base font-bold text-[#1A1A1A]">
                        {nextStay.room.name} ({nextStay.ratePlan.name})
                      </p>
                      <p className="text-xs text-[#374151]">
                        {nextStay.checkInDate} → {nextStay.checkOutDate} ({nextStay.nights} nights) •{' '}
                        <strong className="text-[#168A4A]">{formatInr(nextStay.totalInr)}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {['PENDING_PAYMENT', 'PAYMENT_REJECTED'].includes(nextStay.status) && (
                        <Link
                          href={`/pay/${nextStay.id}`}
                          className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center gap-1.5"
                        >
                          <UploadSimple weight="regular" className="w-4 h-4" />
                          Pay / Upload Proof
                        </Link>
                      )}
                      <Link
                        href={`/dashboard/bookings/${nextStay.id}`}
                        className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center"
                      >
                        Manage booking
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-[#1A1A1A]">My Bookings</h1>
                <Link
                  href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
                  className="btn-primary-yellow px-5 py-2 text-sm inline-flex items-center"
                >
                  New booking
                </Link>
              </div>

              {loadingData ? (
                <p className="text-sm text-[#6B7280]">Loading bookings...</p>
              ) : bookings.length === 0 ? (
                <div className="rounded-[20px] border border-[#E5E7EB] p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#1A1A1A]">No bookings found</p>
                  <Link
                    href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
                    className="btn-primary-yellow px-6 py-2.5 text-sm inline-flex items-center"
                  >
                    Choose a room
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((b) => (
                    <article
                      key={b.id}
                      className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                    >
                      <div className="sm:col-span-3 relative h-32 rounded-xl overflow-hidden bg-[#F3F4F6]">
                        <SafeImage
                          src={b.room.images[0] || DEFAULT_FALLBACK_IMAGE}
                          alt={`${SITE_CONFIG.propertyName} ${b.room.name}`}
                          fill
                          sizes="220px"
                          className="object-cover"
                        />
                      </div>

                      <div className="sm:col-span-6 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold bg-[#F3F4F6] px-2.5 py-0.5 rounded text-[#1A1A1A]">
                            {b.bookingCode}
                          </span>
                          <StatusChip status={b.status} />
                        </div>
                        <p className="text-base font-bold text-[#1A1A1A]">
                          {b.room.name} • {b.ratePlan.name}
                        </p>
                        <p className="text-xs text-[#374151]">
                          {b.checkInDate} → {b.checkOutDate} ({b.nights} nights) • {b.adults + b.children} guests
                        </p>
                        <p className="text-base font-bold text-[#168A4A]">{formatInr(b.totalInr)}</p>
                      </div>

                      <div className="sm:col-span-3 flex flex-col gap-2">
                        {['PENDING_PAYMENT', 'PAYMENT_REJECTED'].includes(b.status) && (
                          <Link
                            href={`/pay/${b.id}`}
                            className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5"
                          >
                            <UploadSimple weight="regular" className="w-4 h-4" />
                            Pay / Upload Proof
                          </Link>
                        )}
                        <Link
                          href={`/dashboard/bookings/${b.id}`}
                          className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center justify-center"
                        >
                          View details
                        </Link>
                        {b.invoice && (
                          <PdfDownloadButton
                            kind="invoice"
                            targetId={b.invoice.id}
                            label="Invoice PDF"
                            className="btn-secondary-outline px-3 py-1.5 text-xs inline-flex items-center justify-center gap-1 cursor-pointer text-[#168A4A]"
                          />
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-[#1A1A1A]">Profile &amp; Account</h1>

              <form
                onSubmit={handleSaveProfile}
                className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-[#1A1A1A]">Personal details</h2>
                {profileMsg && (
                  <p className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534] flex items-center gap-1.5">
                    <CheckCircle weight="regular" className="w-4 h-4" /> {profileMsg}
                  </p>
                )}
                {profileErr && (
                  <p className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#991B1B]">
                    {profileErr}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block text-xs font-semibold text-[#1A1A1A]">
                    Full name
                    <input
                      suppressHydrationWarning
                      required
                      type="text"
                      value={effectiveName}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#1A1A1A]">
                    Email (read-only)
                    <input
                      suppressHydrationWarning
                      disabled
                      type="email"
                      value={user?.email || ''}
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm font-normal text-[#6B7280]"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#1A1A1A]">
                    Phone number
                    <input
                      suppressHydrationWarning
                      type="tel"
                      value={effectivePhone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#1A1A1A]">
                    GSTIN (optional)
                    <input
                      suppressHydrationWarning
                      type="text"
                      value={effectiveGstNumber}
                      onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal uppercase"
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold text-[#1A1A1A]">
                  Address
                  <input
                    suppressHydrationWarning
                    type="text"
                    value={effectiveAddress}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                  />
                </label>

                <button type="submit" disabled={savingProfile} className="btn-primary-yellow px-6 py-2.5 text-sm cursor-pointer">
                  {savingProfile ? 'Saving...' : 'Save profile'}
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-[#1A1A1A]">Change password</h2>
                {pwMsg && (
                  <p className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534]">
                    {pwMsg}
                  </p>
                )}
                {pwErr && (
                  <p className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#991B1B]">
                    {pwErr}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block text-xs font-semibold text-[#1A1A1A]">
                    Current password
                    <input
                      suppressHydrationWarning
                      required
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#1A1A1A]">
                    New password
                    <input
                      suppressHydrationWarning
                      required
                      minLength={4}
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                    />
                  </label>
                </div>
                <button type="submit" disabled={savingPw} className="btn-secondary-outline px-6 py-2.5 text-sm cursor-pointer">
                  {savingPw ? 'Updating...' : 'Update password'}
                </button>
              </form>
            </div>
          )}

          {tab === 'invoices' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-[#1A1A1A]">GST Invoices &amp; Receipts</h1>
              {loadingData ? (
                <p className="text-sm text-[#6B7280]">Loading invoices...</p>
              ) : invoices.length === 0 ? (
                <div className="rounded-[20px] border border-[#E5E7EB] p-10 text-center space-y-2 text-sm text-[#6B7280]">
                  <p>No GST invoices issued yet. Invoices appear once payment is confirmed.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-[16px] border border-[#E5E7EB] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#1A1A1A]">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-xs text-[#6B7280]">• Booking {inv.booking.bookingCode}</span>
                        </div>
                        <p className="text-xs text-[#374151]">
                          {inv.booking.room.name} ({inv.booking.checkInDate} → {inv.booking.checkOutDate})
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          Taxable: {formatInrExact(inv.taxablePaise / 100)} • CGST:{' '}
                          {formatInrExact(inv.cgstPaise / 100)} • SGST: {formatInrExact(inv.sgstPaise / 100)} •{' '}
                          <strong className="text-[#168A4A]">Total: {formatInr(inv.grandTotalInr)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <PdfDownloadButton
                          kind="invoice"
                          targetId={inv.id}
                          label="Invoice PDF"
                          className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        />
                        <Link
                          href={`/invoices/print?type=invoice&id=${inv.id}`}
                          className="btn-secondary-outline px-3 py-2 text-xs inline-flex items-center gap-1"
                        >
                          <Printer weight="regular" className="w-3.5 h-3.5" />
                          Print
                        </Link>
                        {inv.booking.receipt && (
                          <PdfDownloadButton
                            kind="receipt"
                            targetId={inv.booking.receipt.id}
                            label="Receipt PDF"
                            className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'saved' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-bold text-[#1A1A1A]">Saved stays</h1>
                <Link href="/saved" className="text-xs font-semibold underline text-[#374151]">
                  Open saved page
                </Link>
              </div>
              {savedRoomItems.length === 0 ? (
                <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-10 text-center space-y-3">
                  <p className="text-sm text-[#6B7280]">No saved rooms yet for {user.email}.</p>
                  <Link
                    href={`/properties/${SITE_CONFIG.propertySlug}`}
                    className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center"
                  >
                    Browse HIGHLAND rooms
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {savedRoomItems.map((room) => (
                    <RoomCard key={room.slug} room={room} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Direct Property Support Strip */}
          <div className="rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#374151]">Need help with a stay or booking?</span>
            <div className="flex flex-wrap gap-3">
              <a href={SITE_CONFIG.phoneHref} className="inline-flex items-center gap-1 font-semibold underline">
                <Phone weight="regular" className="w-3.5 h-3.5" /> {SITE_CONFIG.bookingsPhone}
              </a>
              <a
                href={SITE_CONFIG.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#168A4A] underline"
              >
                <WhatsappLogo weight="regular" className="w-3.5 h-3.5" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Dashboard sections"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] px-1.5 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 shadow-[0_-4px_18px_rgba(0,0,0,0.06)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                active ? 'bg-[#FFF8E1] text-[#1A1A1A]' : 'text-[#6B7280]'
              }`}
            >
              <Icon weight="regular" className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function UserDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
