'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle,
  Phone,
  Printer,
  Prohibit,
  UploadSimple,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, DemoBookingView, subscribeDemoStoreChange } from '@/src/lib/api';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/Logo';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';
import { StatusChip } from '@/components/StatusChip';

function UserBookingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const bookingId = String(params.id);

  const [booking, setBooking] = useState<DemoBookingView | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [showProofModal, setShowProofModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    document.title = `Booking Details | ${SITE_CONFIG.hotelName}`;
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api.bookings.getById(bookingId);
      setBooking(res.booking);
      const latestWithMedia = res.booking.payments.find((p) => p.mediaKey);
      if (latestWithMedia?.mediaKey) {
        const url = await api.payments.getProofUrl(latestWithMedia.mediaKey);
        setProofUrl(url);
      } else {
        setProofUrl(null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load booking');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/signin?redirect=${encodeURIComponent(`/dashboard/bookings/${bookingId}`)}`);
      return;
    }
    if (user) {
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
  }, [authLoading, user, bookingId, router, load]);

  const handleCancel = async () => {
    if (!booking) return;
    if (!window.confirm(`Request cancellation for booking ${booking.bookingCode}?`)) return;
    setCancelling(true);
    try {
      await api.bookings.cancel(booking.id);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Cancellation failed.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-sm text-[#6B7280]">
        Loading booking...
      </div>
    );
  }

  if (err || !booking) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
          {err || 'Booking not found.'}
        </div>
        <Link href="/dashboard?tab=bookings" className="btn-secondary-outline px-5 py-2 text-sm inline-flex">
          Back to My Bookings
        </Link>
      </div>
    );
  }

  const submittedPayment = booking.payments.find((p) => p.utr || p.mediaKey);
  const canPay = ['PENDING_PAYMENT', 'PAYMENT_REJECTED'].includes(booking.status);
  const canCancel = ['PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'PAYMENT_REJECTED', 'CONFIRMED'].includes(
    booking.status
  );

  const waHref = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
    `Namaste! Booking enquiry for ${booking.bookingCode} (${booking.room.name}, ${booking.checkInDate} to ${booking.checkOutDate}).`
  )}`;

  const timelineSteps = [
    { label: 'Reservation created', done: true },
    {
      label: 'UPI screenshot & UTR submitted',
      done:
        Boolean(submittedPayment) ||
        booking.status === 'CONFIRMED' ||
        booking.status === 'CHECKED_IN' ||
        booking.status === 'COMPLETED',
    },
    {
      label: 'Admin verified & Invoice issued',
      done: ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(booking.status),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 pb-24 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard?tab=bookings"
          className="inline-flex items-center gap-2 text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A]"
        >
          <ArrowLeft weight="regular" className="w-4 h-4" />
          Back to My Bookings
        </Link>
        <Logo size="xs" showSubtitleOnMobile />
      </div>

      <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#1A1A1A] bg-[#F3F4F6] px-3 py-1 rounded-lg">
                {booking.bookingCode}
              </span>
              <StatusChip status={booking.status} />
            </div>
            <h1 className="text-2xl font-bold text-[#1A1A1A] mt-2">
              {booking.room.name} — {booking.ratePlan.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              {booking.checkInDate} (from 12:00 PM) → {booking.checkOutDate} (until 11:00 AM) •{' '}
              {booking.nights} nights
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canPay && (
              <Link
                href={`/pay/${booking.id}`}
                className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center gap-1.5"
              >
                <UploadSimple weight="regular" className="w-4 h-4" />
                {booking.status === 'PAYMENT_REJECTED' ? 'Re-upload Payment Proof' : 'Pay / Upload Proof'}
              </Link>
            )}
            {booking.invoice && (
              <>
                <PdfDownloadButton
                  kind="invoice"
                  targetId={booking.invoice.id}
                  label="Invoice PDF"
                  className="btn-primary-yellow px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                />
                <Link
                  href={`/invoices/print?type=invoice&id=${booking.invoice.id}`}
                  className="btn-secondary-outline px-3 py-2 text-xs sm:text-sm inline-flex items-center gap-1"
                >
                  <Printer weight="regular" className="w-4 h-4" />
                  Print
                </Link>
              </>
            )}
            {booking.receipt && (
              <PdfDownloadButton
                kind="receipt"
                targetId={booking.receipt.id}
                label="Receipt PDF"
                className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              />
            )}
          </div>
        </div>

        {/* Status Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {timelineSteps.map((s) => (
            <div
              key={s.label}
              className={`rounded-xl border p-3 flex items-center gap-2 text-xs font-semibold ${
                s.done
                  ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                  : 'bg-[#FAFAFA] border-[#E5E7EB] text-[#6B7280]'
              }`}
            >
              <CheckCircle weight="regular" className="w-4 h-4 shrink-0" />
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Price Breakup */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-[#E5E7EB]">
          <div className="space-y-2 text-sm">
            <h2 className="font-bold text-[#1A1A1A]">Price &amp; GST Breakup</h2>
            <div className="flex justify-between text-[#374151]">
              <span>Taxable Value</span>
              <span>{formatInrExact(booking.taxablePaise / 100)}</span>
            </div>
            <div className="flex justify-between text-[#374151]">
              <span>CGST ({(booking.gstRatePct / 2).toFixed(1)}%)</span>
              <span>{formatInrExact(booking.cgstPaise / 100)}</span>
            </div>
            <div className="flex justify-between text-[#374151]">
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

          <div className="space-y-2 text-xs sm:text-sm text-[#374151]">
            <h2 className="font-bold text-[#1A1A1A]">Payment Proof &amp; Guest Info</h2>
            <p>
              <strong>Guest:</strong> {booking.guestName} ({booking.guestPhone})
            </p>
            <p>
              <strong>Email:</strong> {booking.guestEmail}
            </p>
            {booking.guestGstNumber && (
              <p>
                <strong>Guest GSTIN:</strong> {booking.guestGstNumber}
              </p>
            )}
            {submittedPayment && (
              <div className="pt-2 space-y-2">
                <p>
                  <strong>UTR:</strong> <span className="font-mono">{submittedPayment.utr || '-'}</span>
                </p>
                {submittedPayment.rejectReason && (
                  <p className="text-[#991B1B]">
                    <strong>Rejection reason:</strong> {submittedPayment.rejectReason}
                  </p>
                )}
                {proofUrl && (
                  <button
                    type="button"
                    onClick={() => setShowProofModal(true)}
                    className="underline text-xs font-semibold text-[#1A1A1A] cursor-pointer"
                  >
                    View uploaded payment screenshot
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Contact & Cancellation Row */}
        <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <a href={SITE_CONFIG.phoneHref} className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Phone weight="regular" className="w-4 h-4" /> Call {SITE_CONFIG.bookingsPhone}
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center gap-1.5 text-[#168A4A]"
            >
              <WhatsappLogo weight="regular" className="w-4 h-4" /> WhatsApp Property
            </a>
          </div>

          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="btn-secondary-outline px-4 py-2 text-xs text-[#991B1B] border-[#FECACA] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Prohibit weight="regular" className="w-4 h-4" />
              {cancelling ? 'Cancelling...' : 'Cancel request'}
            </button>
          )}
        </div>
      </div>

      {showProofModal && proofUrl && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setShowProofModal(false)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <p className="text-sm font-bold text-[#1A1A1A]">Uploaded Payment Screenshot</p>
              <button
                type="button"
                onClick={() => setShowProofModal(false)}
                className="text-xs underline text-[#374151] cursor-pointer"
              >
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={proofUrl} alt="Uploaded payment proof" className="w-full max-h-[70vh] object-contain rounded-xl border border-[#E5E7EB]" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function UserBookingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-12 text-sm text-[#6B7280]">
          Loading booking...
        </div>
      }
    >
      <UserBookingDetailContent />
    </Suspense>
  );
}
