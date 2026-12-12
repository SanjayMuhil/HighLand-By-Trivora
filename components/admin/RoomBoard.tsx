'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Alarm,
  Broom,
  Car,
  CheckCircle,
  Clock,
  CurrencyInr,
  Plus,
  Sparkle,
  UserPlus,
  X,
} from '@phosphor-icons/react';
import { api, DemoBookingView, RoomBoardItem } from '@/src/lib/api';
import { addDays, calculateGstQuote, formatInr, today } from '@/src/utils/dateAndPrice';
import { Button } from '@/components/Button';
import { StatusChip } from '@/components/StatusChip';
import { formatCountdownIst, useAdminAlarm } from './AdminAlarmProvider';

export function RoomBoard({
  board,
  onReload,
}: {
  board: RoomBoardItem[];
  onReload: () => Promise<void>;
}) {
  const { nowMs } = useAdminAlarm();

  const [selectedItem, setSelectedItem] = useState<RoomBoardItem | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [drawerSuccess, setDrawerSuccess] = useState<string | null>(null);

  // Walk-in Book form state (Green box)
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [planCode, setPlanCode] = useState<'breakfast' | 'room_only'>('breakfast');
  const [payMethod, setPayMethod] = useState<'UPI' | 'CASH' | 'CARD' | 'PAY_AT_HOTEL'>('UPI');
  const [amountPaidNow, setAmountPaidNow] = useState<string>('');

  // Occupied Room drawer state (Red box)
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payAddMethod, setPayAddMethod] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [extendDays, setExtendDays] = useState(1);
  const [extendSuppInvoice, setExtendSuppInvoice] = useState(true);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  // Cleaning drawer state (Pink box)
  const [cleaningNote, setCleaningNote] = useState('');

  // Load any payment proof screenshots when inspecting a booked room
  useEffect(() => {
    const b = selectedItem?.activeBooking;
    if (!b) return;
    b.payments.forEach((p) => {
      if (p.mediaKey && !proofUrls[p.mediaKey]) {
        api.payments.getProofUrl(p.mediaKey).then((url) => {
          if (url) {
            setProofUrls((prev) => ({ ...prev, [p.mediaKey!]: url }));
          }
        });
      }
    });
  }, [selectedItem, proofUrls]);

  const openDrawer = (item: RoomBoardItem) => {
    setSelectedItem(item);
    setDrawerError(null);
    setDrawerSuccess(null);
    setShowCancelConfirm(false);
    setCancelReason('');
    setCleaningNote('');
    setPayAmountInput('');
    setGuestName('');
    setGuestPhone('');
    setGuestEmail('');
    setCheckInDate(today());
    setCheckOutDate(addDays(today(), 2));
    setPlanCode('breakfast');
    setPayMethod('UPI');

    const selectedPlan = item.room.ratePlans[0];
    if (selectedPlan) {
      const q = calculateGstQuote({
        nightlyRateInr: selectedPlan.weekdayPriceInr,
        weekendRateInr: selectedPlan.weekendPriceInr,
        checkInIso: today(),
        checkOutIso: addDays(today(), 2),
        roomsCount: 1,
      });
      setAmountPaidNow(String(q.grandTotalInr));
    }
  };

  const handleBookRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setDrawerError(null);
    setActionBusy(true);
    try {
      const plan =
        selectedItem.room.ratePlans.find((p) => p.code === planCode) ||
        selectedItem.room.ratePlans[0];
      await api.admin.createWalkInBooking({
        roomId: selectedItem.room.id,
        ratePlanId: plan.id,
        checkInDate,
        checkOutDate,
        adults,
        children,
        guestName,
        guestEmail: guestEmail || `${guestName.trim().toLowerCase().replace(/\s+/g, '.')}@guest.highland.in`,
        guestPhone,
        paymentMethod: payMethod,
        amountPaidNowInr: payMethod === 'PAY_AT_HOTEL' ? 0 : Number(amountPaidNow || 0),
      });
      setSelectedItem(null);
      await onReload();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Unable to book room.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddPayment = async (booking: DemoBookingView) => {
    const amt = Number(payAmountInput);
    if (!amt || amt <= 0) {
      setDrawerError('Enter a valid amount to record.');
      return;
    }
    setActionBusy(true);
    setDrawerError(null);
    try {
      const res = await api.admin.addBookingPayment({
        bookingId: booking.id,
        amountInr: amt,
        method: payAddMethod,
      });
      setPayAmountInput('');
      setDrawerSuccess(`Recorded ₹${amt} payment.`);
      setSelectedItem((prev) =>
        prev ? { ...prev, activeBooking: res.booking } : null
      );
      await onReload();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Could not add payment.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExtend = async (booking: DemoBookingView) => {
    setActionBusy(true);
    setDrawerError(null);
    try {
      const res = await api.admin.extendBookingStay({
        bookingId: booking.id,
        extraDays: extendDays,
        issueSupplementaryInvoice: extendSuppInvoice,
      });
      setDrawerSuccess(
        res.invoice
          ? `Stay extended by ${extendDays}d & supplementary GST invoice ${res.invoice.invoiceNumber} issued.`
          : `Stay extended by ${extendDays} day(s).`
      );
      setSelectedItem((prev) =>
        prev ? { ...prev, activeBooking: res.booking } : null
      );
      await onReload();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Could not extend stay.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCheckOut = async (booking: DemoBookingView) => {
    setActionBusy(true);
    setDrawerError(null);
    try {
      await api.admin.checkOutRoomBooking(booking.id);
      setSelectedItem(null);
      await onReload();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Could not check out.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancel = async (booking: DemoBookingView) => {
    if (cancelReason.trim().length < 3) {
      setDrawerError('Please enter a cancellation reason.');
      return;
    }
    setActionBusy(true);
    setDrawerError(null);
    try {
      await api.admin.cancelRoomBooking(booking.id, cancelReason.trim());
      setSelectedItem(null);
      await onReload();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Could not cancel booking.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleMarkCleaned = async (item: RoomBoardItem) => {
    setActionBusy(true);
    setDrawerError(null);
    try {
      await api.admin.markRoomCleaned(item.room.id, cleaningNote);
      setSelectedItem(null);
      await onReload();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Could not mark room clean.');
    } finally {
      setActionBusy(false);
    }
  };

  // Live quote preview when booking a green room
  const previewQuote = (() => {
    if (!selectedItem || selectedItem.boardStatus !== 'AVAILABLE') return null;
    const plan =
      selectedItem.room.ratePlans.find((p) => p.code === planCode) ||
      selectedItem.room.ratePlans[0];
    if (!plan || checkOutDate <= checkInDate) return null;
    return calculateGstQuote({
      nightlyRateInr: plan.weekdayPriceInr,
      weekendRateInr: plan.weekendPriceInr,
      checkInIso: checkInDate,
      checkOutIso: checkOutDate,
      roomsCount: 1,
    });
  })();

  return (
    <section aria-label="Room status board" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#1A1A1A]">Room Status Board (101–105)</h2>
          <p className="text-xs text-[#6B7280]">
            Click any box to book, check out, extend stay, or mark room cleaned.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#168A4A]" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#DC2626]" /> Booked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EC4899]" /> Cleaning
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {board.map((item) => {
          const b = item.activeBooking;
          const timer = b ? formatCountdownIst(b.checkOutAt, nowMs) : null;

          let cardClasses = 'bg-[#F0FDF4] border-[#168A4A] text-[#14532D] hover:shadow-md';
          let pillClasses = 'bg-[#168A4A] text-white';
          let statusLabel: string = 'AVAILABLE';

          if (item.boardStatus === 'CLEANING') {
            cardClasses = 'bg-[#FDF2F8] border-[#EC4899] text-[#831843] hover:shadow-md';
            pillClasses = 'bg-[#EC4899] text-white';
            statusLabel = 'CLEANING';
          } else if (item.boardStatus === 'BOOKED' && timer) {
            if (timer.isOverdue) {
              cardClasses =
                'bg-[#FEE2E2] border-2 border-[#B91C1C] text-[#7F1D1D] animate-pulse shadow-md';
              pillClasses = 'bg-[#B91C1C] text-white';
              statusLabel = 'TIME OUT';
            } else if (timer.isSoon) {
              cardClasses = 'bg-[#FFFBEB] border-[#D97706] text-[#78350F] hover:shadow-md';
              pillClasses = 'bg-[#D97706] text-white';
              statusLabel = 'CHECK-OUT SOON';
            } else {
              cardClasses = 'bg-[#FEF2F2] border-[#DC2626] text-[#7F1D1D] hover:shadow-md';
              pillClasses = 'bg-[#DC2626] text-white';
              statusLabel = 'BOOKED';
            }
          }

          return (
            <button
              key={item.room.id}
              type="button"
              onClick={() => openDrawer(item)}
              className={`rounded-[18px] border p-4 text-left transition-all flex flex-col justify-between min-h-[172px] cursor-pointer ${cardClasses}`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xl font-bold tracking-tight">#{item.room.roomNumber}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${pillClasses}`}>
                    {statusLabel}
                  </span>
                </div>
                <p className="text-xs font-bold line-clamp-1 opacity-90">{item.room.name}</p>
              </div>

              <div className="pt-3 space-y-1">
                {item.boardStatus === 'BOOKED' && b && timer && (
                  <>
                    <p className="text-xs font-semibold truncate">{b.guestName}</p>
                    <p className="font-mono text-sm font-bold flex items-center gap-1">
                      <Alarm weight="regular" className="w-4 h-4 shrink-0" />
                      {timer.label}
                    </p>
                    <p className="text-[11px] opacity-80">Out: {b.checkOutDate}</p>
                  </>
                )}

                {item.boardStatus === 'CLEANING' && (
                  <>
                    <p className="text-xs font-semibold flex items-center gap-1">
                      <Broom weight="regular" className="w-4 h-4 shrink-0" />
                      Needs cleaning
                    </p>
                    <p className="text-[11px] opacity-85">
                      Since{' '}
                      {item.room.needsCleaningSince
                        ? new Date(item.room.needsCleaningSince).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'today'}
                    </p>
                  </>
                )}

                {item.boardStatus === 'AVAILABLE' && (
                  <>
                    <p className="text-xs font-semibold">Ready for check-in</p>
                    {item.upcomingBooking ? (
                      <p className="text-[11px] opacity-85 truncate">
                        Next: {item.upcomingBooking.guestName} ({item.upcomingBooking.checkInDate})
                      </p>
                    ) : (
                      <p className="text-[11px] opacity-80">Click to book walk-in</p>
                    )}
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Action Slide-Over Drawer */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex justify-end"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-lg h-full bg-white shadow-2xl border-l border-[#E5E7EB] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-[#6B7280]">
                  Room #{selectedItem.room.roomNumber}
                </p>
                <h3 className="text-xl font-bold text-[#1A1A1A]">{selectedItem.room.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close room drawer"
                className="w-11 h-11 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X weight="regular" className="w-5 h-5" />
              </button>
            </div>

            {drawerError && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-semibold text-[#991B1B]">
                {drawerError}
              </div>
            )}
            {drawerSuccess && (
              <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534]">
                {drawerSuccess}
              </div>
            )}

            {/* 1. GREEN ROOM -> BOOK WALK-IN */}
            {selectedItem.boardStatus === 'AVAILABLE' && (
              <form onSubmit={handleBookRoom} className="space-y-4">
                <div className="rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 text-xs text-[#166534] font-semibold flex items-center gap-2">
                  <UserPlus weight="regular" className="w-4 h-4 shrink-0" />
                  Book Room #{selectedItem.room.roomNumber} ({selectedItem.room.name}) directly
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
                  <label className="sm:col-span-2">
                    Guest Full Name
                    <input
                      suppressHydrationWarning
                      required
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Ramesh Verma"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Phone
                    <input
                      suppressHydrationWarning
                      required
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="9845011223"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Email (optional)
                    <input
                      suppressHydrationWarning
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="guest@example.com"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Check-in
                    <input
                      suppressHydrationWarning
                      required
                      type="date"
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Check-out
                    <input
                      suppressHydrationWarning
                      required
                      type="date"
                      value={checkOutDate}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Adults
                    <input
                      suppressHydrationWarning
                      type="number"
                      min={1}
                      max={selectedItem.room.maxSleeps}
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Children
                    <input
                      suppressHydrationWarning
                      type="number"
                      min={0}
                      max={3}
                      value={children}
                      onChange={(e) => setChildren(Number(e.target.value))}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                    />
                  </label>
                  <label>
                    Rate Plan
                    <select
                      suppressHydrationWarning
                      value={planCode}
                      onChange={(e) => setPlanCode(e.target.value as 'breakfast' | 'room_only')}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm bg-white font-normal"
                    >
                      {selectedItem.room.ratePlans.map((rp) => (
                        <option key={rp.id} value={rp.code}>
                          {rp.name} ({formatInr(rp.weekdayPriceInr)})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Payment Method
                    <select
                      suppressHydrationWarning
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm bg-white font-normal"
                    >
                      <option value="UPI">UPI</option>
                      <option value="CASH">Cash</option>
                      <option value="CARD">Card</option>
                      <option value="PAY_AT_HOTEL">Pay at check-out</option>
                    </select>
                  </label>
                  {payMethod !== 'PAY_AT_HOTEL' && (
                    <label className="sm:col-span-2">
                      Amount Paid Now (INR)
                      <input
                        suppressHydrationWarning
                        type="number"
                        min={0}
                        value={amountPaidNow}
                        onChange={(e) => setAmountPaidNow(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
                      />
                    </label>
                  )}
                </div>

                {previewQuote && (
                  <div className="rounded-xl border border-[#E6C79C] bg-[#FFF8E1] p-3 text-xs space-y-1">
                    <p className="font-bold text-[#1A1A1A]">
                      {previewQuote.nights} night(s) • GST {previewQuote.gstPercent}%
                    </p>
                    <p className="text-sm font-bold text-[#168A4A]">
                      Total with taxes: {previewQuote.formattedGrandTotal}
                    </p>
                  </div>
                )}

                <Button type="submit" loading={actionBusy} className="w-full">
                  <Sparkle weight="regular" className="w-4 h-4" />
                  Confirm &amp; Check In Room #{selectedItem.room.roomNumber}
                </Button>
              </form>
            )}

            {/* 2. RED / AMBER ROOM -> ACTIVE STAY ACTIONS */}
            {selectedItem.boardStatus === 'BOOKED' && selectedItem.activeBooking && (
              (() => {
                const b = selectedItem.activeBooking;
                const timer = formatCountdownIst(b.checkOutAt, nowMs);
                return (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#1A1A1A]">{b.bookingCode}</span>
                        <StatusChip status={b.status} />
                      </div>
                      <p className="text-base font-bold text-[#1A1A1A]">{b.guestName}</p>
                      <p className="text-xs text-[#374151]">
                        {b.guestPhone} • {b.guestEmail}
                      </p>
                      <p className="text-xs text-[#374151]">
                        Stay: {b.checkInDate} → {b.checkOutDate} ({b.nights} nights)
                      </p>
                      <p
                        className={`font-mono text-sm font-bold flex items-center gap-1.5 ${
                          timer.isOverdue ? 'text-[#DC2626]' : 'text-[#168A4A]'
                        }`}
                      >
                        <Clock weight="regular" className="w-4 h-4" />
                        {timer.isOverdue ? `OVERDUE ${timer.label}` : `Countdown: ${timer.label}`}
                      </p>
                      {selectedItem.parkingSlot && (
                        <p className="text-xs font-semibold text-[#168A4A] flex items-center gap-1.5">
                          <Car weight="regular" className="w-4 h-4" />
                          Parking {selectedItem.parkingSlot.slotCode} ({selectedItem.parkingSlot.vehicleNumber})
                        </p>
                      )}
                      <div className="pt-2 border-t border-[#E5E7EB] grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[#6B7280] block">Total</span>
                          <strong className="text-[#1A1A1A]">{formatInr(b.totalInr)}</strong>
                        </div>
                        <div>
                          <span className="text-[#6B7280] block">Paid</span>
                          <strong className="text-[#168A4A]">{formatInr(b.amountPaidInr)}</strong>
                        </div>
                        <div>
                          <span className="text-[#6B7280] block">Balance</span>
                          <strong className={b.balanceDueInr > 0 ? 'text-[#DC2626]' : 'text-[#168A4A]'}>
                            {formatInr(b.balanceDueInr)}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Payments & Screenshots */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase text-[#6B7280]">Recorded Payments</h4>
                      {b.payments.length === 0 ? (
                        <p className="text-xs text-[#6B7280]">No payments recorded yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {b.payments.map((p) => {
                            const url = p.mediaKey ? proofUrls[p.mediaKey] : null;
                            return (
                              <div
                                key={p.id}
                                className="rounded-xl border border-[#E5E7EB] p-3 flex items-center justify-between gap-3 text-xs"
                              >
                                <div>
                                  <p className="font-bold text-[#1A1A1A]">
                                    {formatInr(p.amountInr)} • {p.method}
                                  </p>
                                  <p className="text-[#6B7280]">
                                    UTR/Ref: <span className="font-mono">{p.utr || 'N/A'}</span> ({p.status})
                                  </p>
                                </div>
                                {url && (
                                  <button
                                    type="button"
                                    onClick={() => setZoomImg(url)}
                                    className="w-12 h-12 rounded-lg overflow-hidden border border-[#D1D5DB] shrink-0 cursor-pointer"
                                    aria-label="Zoom payment screenshot"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt="Payment proof" className="w-full h-full object-cover" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Add Payment */}
                    <div className="rounded-2xl border border-[#E5E7EB] p-4 space-y-2.5">
                      <p className="text-xs font-bold text-[#1A1A1A] flex items-center gap-1.5">
                        <CurrencyInr weight="regular" className="w-4 h-4 text-[#168A4A]" />
                        Add Payment
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          suppressHydrationWarning
                          type="number"
                          min={1}
                          value={payAmountInput}
                          onChange={(e) => setPayAmountInput(e.target.value)}
                          placeholder="Amount ₹"
                          className="w-28 min-h-[40px] rounded-xl border border-[#D1D5DB] px-2.5 text-sm"
                        />
                        <select
                          suppressHydrationWarning
                          value={payAddMethod}
                          onChange={(e) => setPayAddMethod(e.target.value as typeof payAddMethod)}
                          className="min-h-[40px] rounded-xl border border-[#D1D5DB] px-2.5 text-sm bg-white"
                        >
                          <option value="UPI">UPI</option>
                          <option value="CASH">Cash</option>
                          <option value="CARD">Card</option>
                        </select>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={actionBusy}
                          onClick={() => handleAddPayment(b)}
                        >
                          <Plus weight="regular" className="w-3.5 h-3.5" />
                          Record
                        </Button>
                      </div>
                    </div>

                    {/* Extend Stay */}
                    <div className="rounded-2xl border border-[#E5E7EB] p-4 space-y-2.5">
                      <p className="text-xs font-bold text-[#1A1A1A]">Extend Stay</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          suppressHydrationWarning
                          type="number"
                          min={1}
                          max={14}
                          value={extendDays}
                          onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value)))}
                          className="w-20 min-h-[40px] rounded-xl border border-[#D1D5DB] px-2.5 text-sm"
                        />
                        <span className="text-xs text-[#374151]">extra night(s)</span>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={actionBusy}
                          onClick={() => handleExtend(b)}
                        >
                          Extend stay
                        </Button>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                        <input
                          suppressHydrationWarning
                          type="checkbox"
                          checked={extendSuppInvoice}
                          onChange={(e) => setExtendSuppInvoice(e.target.checked)}
                          className="w-4 h-4 accent-[#FFC83D]"
                        />
                        Issue supplementary GST invoice automatically
                      </label>
                    </div>

                    {/* Check Out & Cancel */}
                    <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
                      <div className="flex flex-wrap gap-2.5">
                        <Button
                          variant="primary"
                          loading={actionBusy}
                          onClick={() => handleCheckOut(b)}
                          className="flex-1"
                        >
                          <CheckCircle weight="regular" className="w-4 h-4" />
                          Check out (Mark Cleaning)
                        </Button>
                        <Link
                          href={`/admin/bookings/${b.id}`}
                          className="btn-secondary-outline px-4 min-h-[44px] inline-flex items-center text-xs font-bold"
                        >
                          Full booking page
                        </Link>
                      </div>

                      {!showCancelConfirm ? (
                        <button
                          type="button"
                          onClick={() => setShowCancelConfirm(true)}
                          className="text-xs font-semibold text-[#DC2626] underline cursor-pointer"
                        >
                          Cancel booking
                        </button>
                      ) : (
                        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 space-y-2">
                          <input
                            suppressHydrationWarning
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Reason for cancellation (required)..."
                            className="w-full min-h-[40px] rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs"
                          />
                          <div className="flex gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={actionBusy}
                              onClick={() => handleCancel(b)}
                            >
                              Confirm Cancel
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setShowCancelConfirm(false)}
                            >
                              Back
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            )}

            {/* 3. PINK ROOM -> NEEDS CLEANING */}
            {selectedItem.boardStatus === 'CLEANING' && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FDF2F8] border border-[#FBCFE8] p-4 space-y-1.5 text-sm text-[#831843]">
                  <p className="font-bold flex items-center gap-2">
                    <Broom weight="regular" className="w-5 h-5" />
                    Needs cleaning
                  </p>
                  <p className="text-xs">
                    Since:{' '}
                    {selectedItem.room.needsCleaningSince
                      ? new Date(selectedItem.room.needsCleaningSince).toLocaleString('en-IN')
                      : 'Earlier today'}
                  </p>
                </div>

                <label className="block text-xs font-semibold text-[#1A1A1A]">
                  Cleaning note (optional)
                  <textarea
                    suppressHydrationWarning
                    rows={3}
                    value={cleaningNote}
                    onChange={(e) => setCleaningNote(e.target.value)}
                    placeholder="Fresh linens placed, bathroom sanitized, AC & Wi-Fi tested..."
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-sm font-normal"
                  />
                </label>

                <Button
                  variant="primary"
                  loading={actionBusy}
                  onClick={() => handleMarkCleaned(selectedItem)}
                  className="w-full"
                >
                  <CheckCircle weight="regular" className="w-4 h-4" />
                  Mark cleaned (Set Available)
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {zoomImg && (
        <div
          className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomImg(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomImg}
            alt="Payment screenshot"
            className="max-w-full max-h-[85vh] rounded-xl object-contain"
          />
        </div>
      )}
    </section>
  );
}
