'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Copy,
  Phone,
  Printer,
  UploadSimple,
  Warning,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { IS_DEMO_MODE, SITE_CONFIG } from '@/src/config';
import { api, DemoBookingView, subscribeDemoStoreChange } from '@/src/lib/api';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';

function PayBookingContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const bookingId = String(params.id);

  const [booking, setBooking] = useState<DemoBookingView | null>(null);
  const [upiId, setUpiId] = useState<string>(SITE_CONFIG.upiId);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [utr, setUtr] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    document.title = `Complete payment | ${SITE_CONFIG.hotelName}`;
  }, []);

  const fetchBooking = useCallback(async () => {
    try {
      const [res, settings] = await Promise.all([
        api.bookings.getById(bookingId),
        api.site.getPublicSettings(),
      ]);
      setBooking(res.booking);
      if (settings.upiId) setUpiId(settings.upiId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load booking payment page.');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/signin?redirect=${encodeURIComponent(`/pay/${bookingId}`)}`);
      return;
    }
    if (user) {
      const t = setTimeout(() => {
        void fetchBooking();
      }, 0);
      const unsub = subscribeDemoStoreChange(() => {
        void fetchBooking();
      });
      return () => {
        clearTimeout(t);
        unsub();
      };
    }
  }, [authLoading, user, bookingId, router, fetchBooking]);

  const upiDeepLink = useMemo(() => {
    if (!booking) return '';
    const paramsObj = new URLSearchParams({
      pa: upiId,
      pn: SITE_CONFIG.upiPayeeName,
      am: String(booking.amountDueNowInr),
      cu: 'INR',
      tn: booking.bookingCode,
    });
    return `upi://pay?${paramsObj.toString()}`;
  }, [booking, upiId]);

  useEffect(() => {
    if (!upiDeepLink) return;
    QRCode.toDataURL(upiDeepLink, { width: 240, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [upiDeepLink]);

  useEffect(() => {
    if (!booking?.holdExpiresAt || booking.status !== 'PENDING_PAYMENT') {
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(booking.holdExpiresAt!).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    const init = setTimeout(updateTimer, 0);
    const t = setInterval(updateTimer, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(t);
    };
  }, [booking?.holdExpiresAt, booking?.status]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const chosen = e.target.files?.[0];
    if (!chosen) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(chosen.type.toLowerCase())) {
      setUploadError('Please upload a JPG, PNG, or WebP screenshot only.');
      return;
    }
    if (chosen.size > 5 * 1024 * 1024) {
      setUploadError('Screenshot file size must be 5 MB or less.');
      return;
    }

    setFile(chosen);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(chosen);
  };

  const handleCopyUpi = async () => {
    await navigator.clipboard?.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !file) {
      setUploadError('Please select a payment screenshot first.');
      return;
    }
    if (utr.trim().length < 6) {
      setUploadError('Please enter a valid UPI Transaction ID (UTR).');
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      await api.payments.submitProof({
        bookingId: booking.id,
        utr: utr.trim(),
        file,
      });
      setSubmittedMessage('Your payment is under review.');
      await fetchBooking();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload payment proof.');
    } finally {
      setUploading(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-[#6B7280]">
        Loading payment details...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-5 text-sm text-[#991B1B]">
          {error || 'Booking not found.'}
        </div>
        <Link href="/dashboard" className="btn-primary-yellow px-6 py-2.5 inline-flex items-center text-sm">
          Go to Dashboard
        </Link>
      </div>
    );
  }

  const latestRejected = booking.payments.find((p) => p.status === 'REJECTED');
  const canSubmitProof = booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_REJECTED';

  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
    `Namaste! Booking ID: ${booking.bookingCode} (${booking.room.name}, ${booking.checkInDate} to ${booking.checkOutDate}). Amount: ${formatInr(booking.amountDueNowInr)}.`
  )}`;

  const mm = secondsLeft !== null ? String(Math.floor(secondsLeft / 60)).padStart(2, '0') : '00';
  const ss = secondsLeft !== null ? String(secondsLeft % 60).padStart(2, '0') : '00';

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 pb-24 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/dashboard/bookings/${booking.id}`}
          className="inline-flex items-center gap-2 text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px]"
        >
          <ArrowLeft weight="regular" className="w-4 h-4" />
          Back to Booking Details
        </Link>
        <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-[#FFF8E1] border border-[#E6C79C] text-[#1A1A1A]">
          Booking ID: {booking.bookingCode}
        </span>
      </div>

      {/* Review / Confirmed / Expired Banners */}
      {(booking.status === 'PAYMENT_SUBMITTED' || submittedMessage) && (
        <div className="rounded-[20px] border border-[#BBF7D0] bg-[#DCFCE7] p-6 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle weight="regular" className="w-7 h-7 text-[#168A4A] shrink-0" />
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-[#1A1A1A]">
                {submittedMessage || 'Your payment is under review.'}
              </h1>
              <p className="text-sm text-[#166534]">
                Booking ID: <strong>{booking.bookingCode}</strong> • Status: <strong>{booking.status}</strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={`/dashboard/bookings/${booking.id}`} className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center">
              Track status in Dashboard
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#168A4A] text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <WhatsappLogo weight="regular" className="w-4 h-4" />
              Message property
            </a>
          </div>
        </div>
      )}

      {booking.status === 'CONFIRMED' && (
        <div className="rounded-[20px] border border-[#BBF7D0] bg-[#DCFCE7] p-6 space-y-3">
          <h1 className="text-xl font-bold text-[#1A1A1A]">Payment Confirmed</h1>
          <p className="text-sm text-[#166534]">
            Your stay is confirmed! Download your GST Tax Invoice and Payment Receipt below.
          </p>
          <div className="flex flex-wrap gap-3">
            {booking.invoice && (
              <>
                <PdfDownloadButton
                  kind="invoice"
                  targetId={booking.invoice.id}
                  label={`Download Invoice (${booking.invoice.invoiceNumber})`}
                  className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                />
                <Link
                  href={`/invoices/print?type=invoice&id=${booking.invoice.id}`}
                  className="btn-secondary-outline px-4 py-2.5 text-sm inline-flex items-center gap-1.5"
                >
                  <Printer weight="regular" className="w-4 h-4" />
                  Print Invoice
                </Link>
              </>
            )}
            {booking.receipt && (
              <PdfDownloadButton
                kind="receipt"
                targetId={booking.receipt.id}
                label={`Download Receipt (${booking.receipt.receiptNumber})`}
                className="btn-secondary-outline px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
              />
            )}
          </div>
        </div>
      )}

      {booking.status === 'EXPIRED' && (
        <div className="rounded-[20px] border border-[#FECACA] bg-[#FEF2F2] p-6 space-y-3">
          <h1 className="text-xl font-bold text-[#991B1B]">Hold expired</h1>
          <p className="text-sm text-[#991B1B]">
            This reservation hold has expired and the dates were released. Please create a new reservation.
          </p>
          <Link href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`} className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex">
            Book again
          </Link>
        </div>
      )}

      {booking.status === 'PAYMENT_REJECTED' && latestRejected?.rejectReason && (
        <div className="rounded-[20px] border border-[#FECACA] bg-[#FEF2F2] p-5 flex items-start gap-3">
          <Warning weight="regular" className="w-6 h-6 text-[#DC2626] shrink-0" />
          <div>
            <p className="text-sm font-bold text-[#991B1B]">Previous payment proof rejected</p>
            <p className="text-xs sm:text-sm text-[#991B1B] mt-0.5">Reason: {latestRejected.rejectReason}</p>
            <p className="text-xs text-[#6B7280] mt-1">Please re-upload a clear screenshot and UTR below.</p>
          </div>
        </div>
      )}

      {canSubmitProof && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: UPI QR + App Deep Links */}
          <div className="lg:col-span-6 rounded-[20px] border border-[#E6C79C] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase text-[#6B7280]">Amount to pay now ({booking.payNowPercent}%)</p>
                <p className="text-3xl font-bold text-[#168A4A] mt-0.5">{formatInr(booking.amountDueNowInr)}</p>
              </div>
              {secondsLeft !== null && (
                <div className="rounded-xl bg-[#FFF8E1] border border-[#E6C79C] px-3 py-2 text-right">
                  <p className="text-[10px] uppercase font-bold text-[#6B7280] flex items-center gap-1 justify-end">
                    <Clock weight="regular" className="w-3.5 h-3.5" />
                    Hold expires
                  </p>
                  <p className="font-mono text-sm font-bold text-[#1A1A1A]">{mm}:{ss}</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] p-5 flex flex-col items-center text-center space-y-3">
              {qrDataUrl ? (
                <Image
                  src={qrDataUrl}
                  alt={`UPI QR Code for ${booking.bookingCode}`}
                  width={220}
                  height={220}
                  unoptimized
                  className="rounded-xl border border-[#E5E7EB] bg-white p-2"
                />
              ) : (
                <div className="w-[220px] h-[220px] rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center text-xs text-[#6B7280]">
                  Generating QR...
                </div>
              )}

              <div className="w-full space-y-1.5">
                <p className="text-xs text-[#6B7280]">
                  Pay to UPI ID {IS_DEMO_MODE && <span className="font-semibold text-[#B45309]">(Demo)</span>}
                </p>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#D1D5DB] px-3 py-2">
                  <span className="font-mono text-sm font-bold text-[#1A1A1A] truncate">{upiId}</span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="btn-secondary-outline px-3 py-1.5 text-xs min-h-[36px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Copy weight="regular" className="w-3.5 h-3.5" />
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            {/* UPI Deep-link App Buttons */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase text-[#6B7280]">Or pay using installed UPI app</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <a
                  href={upiDeepLink}
                  className="btn-secondary-outline px-3 py-2.5 text-xs font-bold inline-flex items-center justify-center text-center"
                >
                  Google Pay
                </a>
                <a
                  href={upiDeepLink}
                  className="btn-secondary-outline px-3 py-2.5 text-xs font-bold inline-flex items-center justify-center text-center"
                >
                  PhonePe
                </a>
                <a
                  href={upiDeepLink}
                  className="btn-secondary-outline px-3 py-2.5 text-xs font-bold inline-flex items-center justify-center text-center"
                >
                  Paytm
                </a>
              </div>
            </div>
          </div>

          {/* Right: Screenshot + UTR Upload Form */}
          <form
            onSubmit={handleUploadSubmit}
            className="lg:col-span-6 rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-5"
          >
            <div>
              <h2 className="text-xl font-bold text-[#1A1A1A]">Submit UPI payment proof</h2>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
                Upload a clear screenshot (JPG, PNG, or WebP, max 5 MB) showing success &amp; UTR.
              </p>
            </div>

            {uploadError && (
              <div role="alert" className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs sm:text-sm text-[#991B1B]">
                {uploadError}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#1A1A1A]">
                Payment screenshot (JPG, PNG, WebP — max 5 MB) *
                <input
                  suppressHydrationWarning
                  required
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="mt-1.5 block w-full text-xs text-[#374151] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#FFF8E1] file:text-[#1A1A1A] file:font-semibold file:cursor-pointer"
                />
              </label>

              {previewUrl && (
                <div className="relative w-full h-48 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Selected payment screenshot preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
            </div>

            <label className="block text-xs font-semibold text-[#1A1A1A]">
              UPI Transaction ID / UTR (12-digit ref) *
              <input
                suppressHydrationWarning
                required
                type="text"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="e.g. 434218765432"
                minLength={6}
                maxLength={64}
                className="mt-1 w-full min-h-[46px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-mono font-normal"
              />
            </label>

            <button
              type="submit"
              disabled={uploading}
              className="btn-primary-yellow w-full py-3.5 text-sm sm:text-base cursor-pointer flex items-center justify-center gap-2"
            >
              <UploadSimple weight="regular" className="w-5 h-5" />
              <span>{uploading ? 'Compressing & saving...' : 'Submit payment proof'}</span>
            </button>

            <div className="pt-3 border-t border-[#E5E7EB] space-y-1 text-xs text-[#6B7280]">
              <p>
                Summary: {booking.room.name} ({booking.ratePlan.name}) • {booking.checkInDate} to{' '}
                {booking.checkOutDate}
              </p>
              <p>
                Taxable: {formatInrExact(booking.taxablePaise / 100)} + GST ({booking.gstRatePct}%):{' '}
                {formatInrExact((booking.cgstPaise + booking.sgstPaise) / 100)} = Total{' '}
                <strong>{formatInr(booking.totalInr)}</strong>
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a href={SITE_CONFIG.phoneHref} className="inline-flex items-center gap-1 underline text-[#1A1A1A]">
                  <Phone weight="regular" className="w-3.5 h-3.5" /> Bookings: {SITE_CONFIG.bookingsPhone}
                </a>
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline text-[#168A4A]">
                  <WhatsappLogo weight="regular" className="w-3.5 h-3.5" /> WhatsApp Help
                </a>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function PayBookingPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-[#6B7280]">Loading payment details...</div>}>
      <PayBookingContent />
    </Suspense>
  );
}
