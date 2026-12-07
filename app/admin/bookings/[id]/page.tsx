'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowSquareOut,
  CheckCircle,
  MagnifyingGlassPlus,
  Printer,
  Prohibit,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, DemoBookingView, subscribeDemoStoreChange } from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/Logo';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';
import { StatusChip } from '@/components/StatusChip';

function AdminBookingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const bookingId = String(params.id);

  const [booking, setBooking] = useState<DemoBookingView | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Review Booking | Admin | ${SITE_CONFIG.hotelName}`;
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api.admin.getBookingDetail(bookingId);
      setBooking(res.booking);
      setNotes(res.booking.internalNotes || '');
      const latestWithMedia = res.booking.payments.find((p) => p.mediaKey);
      if (latestWithMedia?.mediaKey) {
        const url = await api.payments.getProofUrl(latestWithMedia.mediaKey);
        setProofUrl(url);
      } else {
        setProofUrl(null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load booking.');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (!authLoading && (!user || !isAdminUser(user))) {
      router.replace(user ? '/dashboard' : '/signin?redirect=/admin');
      return;
    }
    if (isAdminUser(user)) {
      const t = setTimeout(() => {
        void load();
      }, 0);
      const unsub = subscribeDemoStoreChange(() => {
        void load();
      });
      return () => {
        clearTimeout(t);
        unsub();
      };
    }
  }, [authLoading, user, router, load]);

  const runAction = async (fn: () => Promise<unknown>, successText: string) => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      await fn();
      setMsg(successText);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#6B7280]">Loading booking...</div>;
  }

  if (!booking) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-4">
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
          {err || 'Booking not found.'}
        </div>
        <Link href="/admin?tab=bookings" className="btn-secondary-outline px-5 py-2 text-sm inline-flex">
          Back to Admin Bookings
        </Link>
      </div>
    );
  }

  const latestProofPayment =
    booking.payments.find((p) => p.status === 'SUBMITTED' || p.status === 'CONFIRMED') ||
    booking.payments[0];

  const propertyWaHref = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
    `HIGH GUESTHOUSE Update — Booking ID: ${booking.bookingCode}, Guest: ${booking.guestName} (${booking.guestPhone}), Room: ${booking.room.name}, Dates: ${booking.checkInDate} to ${booking.checkOutDate}, Total: ${formatInr(booking.totalInr)}.`
  )}`;

  const openFullSizeProof = () => {
    if (!proofUrl) return;
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (win) {
      win.document.write(
        `<!doctype html><html><head><title>Payment Proof - ${booking.bookingCode}</title></head><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="${proofUrl}" style="max-width:100vw;max-height:100vh;object-fit:contain;" /></body></html>`
      );
      win.document.close();
    } else {
      setZoomUrl(proofUrl);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link
            href="/admin?tab=bookings"
            className="inline-flex items-center gap-2 text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A]"
          >
            <ArrowLeft weight="regular" className="w-4 h-4" />
            Back to Bookings
          </Link>
          <Logo size="xs" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-bold bg-[#F3F4F6] px-3 py-1 rounded-lg text-[#1A1A1A]">
            {booking.bookingCode}
          </span>
          <StatusChip status={booking.status} />
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-sm font-semibold text-[#166534]">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-sm text-[#991B1B]">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Guest + Price + Actions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#1A1A1A]">
              {booking.room.name} ({booking.ratePlan.name})
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-[#374151]">
              <p><strong>Guest:</strong> {booking.guestName}</p>
              <p><strong>Phone:</strong> {booking.guestPhone}</p>
              <p><strong>Email:</strong> {booking.guestEmail}</p>
              <p><strong>Guests / Rooms:</strong> {booking.adults + booking.children} / {booking.roomsCount}</p>
              <p><strong>Check-in:</strong> {booking.checkInDate} (12:00 PM)</p>
              <p><strong>Check-out:</strong> {booking.checkOutDate} (11:00 AM)</p>
              {booking.guestGstNumber && (
                <p className="sm:col-span-2"><strong>Guest GSTIN:</strong> {booking.guestGstNumber}</p>
              )}
              {booking.specialRequests && (
                <p className="sm:col-span-2"><strong>Requests:</strong> {booking.specialRequests}</p>
              )}
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span>Taxable Value</span>
                <span>{formatInrExact(booking.taxablePaise / 100)}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST ({(booking.gstRatePct / 2).toFixed(1)}%)</span>
                <span>{formatInrExact(booking.cgstPaise / 100)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST ({(booking.gstRatePct / 2).toFixed(1)}%)</span>
                <span>{formatInrExact(booking.sgstPaise / 100)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#6B7280]">
                <span>Round-off</span>
                <span>
                  {booking.roundOffPaise === 0
                    ? '₹0.00'
                    : `${booking.roundOffPaise > 0 ? '+' : '-'}${formatInrExact(
                        Math.abs(booking.roundOffPaise) / 100
                      )}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E7EB] font-bold text-[#168A4A] text-base">
                <span>Grand Total</span>
                <span>{formatInr(booking.totalInr)}</span>
              </div>
            </div>
          </div>

          {/* Admin Actions */}
          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1A1A1A]">Admin Actions</h2>
            <div className="flex flex-wrap gap-2.5">
              {['PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'PAYMENT_REJECTED'].includes(booking.status) &&
                Boolean(latestProofPayment) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => api.admin.confirmPayment(booking.id, notes),
                        'Payment confirmed. GST tax invoice and payment receipt issued.'
                      )
                    }
                    className="btn-primary-yellow px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle weight="regular" className="w-4 h-4" />
                    Confirm payment
                  </button>
                )}

              {['PENDING_PAYMENT', 'PAYMENT_SUBMITTED'].includes(booking.status) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm text-[#991B1B] border-[#FECACA] cursor-pointer"
                >
                  Reject payment
                </button>
              )}

              {booking.status === 'CONFIRMED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => api.admin.updateBookingStatus(booking.id, 'CHECKED_IN'),
                      'Marked as CHECKED_IN.'
                    )
                  }
                  className="btn-primary-yellow px-4 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  Mark checked-in
                </button>
              )}

              {booking.status === 'CHECKED_IN' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => api.admin.updateBookingStatus(booking.id, 'COMPLETED'),
                      'Marked as COMPLETED (checked-out).'
                    )
                  }
                  className="btn-primary-yellow px-4 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  Mark checked-out
                </button>
              )}

              {!['CANCELLED', 'EXPIRED', 'COMPLETED'].includes(booking.status) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm('Cancel this booking?')) return;
                    runAction(
                      () => api.admin.updateBookingStatus(booking.id, 'CANCELLED'),
                      'Booking cancelled.'
                    );
                  }}
                  className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Prohibit weight="regular" className="w-4 h-4" />
                  Cancel booking
                </button>
              )}

              {booking.invoice && (
                <>
                  <PdfDownloadButton
                    kind="invoice"
                    targetId={booking.invoice.id}
                    label="Invoice PDF"
                    className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                  />
                  <Link
                    href={`/invoices/print?type=invoice&id=${booking.invoice.id}`}
                    className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
                  >
                    <Printer weight="regular" className="w-4 h-4" />
                    Print
                  </Link>
                </>
              )}

              <a
                href={propertyWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 text-[#168A4A]"
              >
                <WhatsappLogo weight="regular" className="w-4 h-4" />
                WhatsApp Booking Summary
              </a>
            </div>

            {showRejectBox && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-3">
                <label className="block text-xs font-bold text-[#991B1B]">
                  Rejection reason (shown to guest)
                  <input
                    suppressHydrationWarning
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. UTR mismatch / unclear screenshot"
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#FCA5A5] bg-white px-3 text-sm text-[#1A1A1A] font-normal"
                  />
                </label>
                <button
                  type="button"
                  disabled={busy || rejectReason.trim().length < 3}
                  onClick={() =>
                    runAction(async () => {
                      await api.admin.rejectPayment(booking.id, rejectReason.trim());
                      setShowRejectBox(false);
                    }, 'Payment rejected and guest notified.')
                  }
                  className="btn-primary-yellow px-4 py-2 text-xs cursor-pointer"
                >
                  Confirm reject
                </button>
              </div>
            )}

            <div className="pt-4 border-t border-[#E5E7EB] space-y-2">
              <label className="block text-xs font-bold text-[#1A1A1A]">
                Internal admin notes
                <textarea
                  suppressHydrationWarning
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-xs sm:text-sm font-normal"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => api.admin.updateBookingNotes(booking.id, notes),
                    'Internal note saved.'
                  )
                }
                className="btn-secondary-outline px-4 py-2 text-xs cursor-pointer"
              >
                Save note
              </button>
            </div>
          </div>
        </div>

        {/* Right: Payment Proof Screenshot Viewer */}
        <div className="lg:col-span-5 rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1A1A1A]">UPI Payment Proof &amp; UTR</h2>
          {!latestProofPayment ? (
            <p className="text-sm text-[#6B7280]">No payment record uploaded yet.</p>
          ) : (
            <div className="space-y-3 text-xs sm:text-sm">
              <p><strong>Status:</strong> {latestProofPayment.status}</p>
              <p>
                <strong>UTR:</strong>{' '}
                <span className="font-mono font-bold text-[#1A1A1A]">
                  {latestProofPayment.utr || 'Not submitted yet'}
                </span>
              </p>
              <p><strong>Amount:</strong> {formatInr(latestProofPayment.amountInr)}</p>
              {proofUrl ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proofUrl}
                      alt="Guest UPI payment screenshot"
                      className="w-full max-h-80 object-contain cursor-zoom-in"
                      onClick={() => setZoomUrl(proofUrl)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomUrl(proofUrl)}
                      className="btn-secondary-outline px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MagnifyingGlassPlus weight="regular" className="w-4 h-4" />
                      Zoom screenshot
                    </button>
                    <button
                      type="button"
                      onClick={openFullSizeProof}
                      className="btn-secondary-outline px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowSquareOut weight="regular" className="w-4 h-4" />
                      Open full size
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#6B7280] rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] p-4">
                  No screenshot image attached yet.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Zoom Modal */}
      {zoomUrl && (
        <div
          className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomUrl(null)}
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setZoomUrl(null)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center cursor-pointer"
          >
            <X weight="regular" className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomUrl}
            alt="Zoomed UPI screenshot"
            className="max-w-full max-h-[90vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

export default function AdminBookingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#6B7280]">
          Loading booking...
        </div>
      }
    >
      <AdminBookingDetailContent />
    </Suspense>
  );
}
