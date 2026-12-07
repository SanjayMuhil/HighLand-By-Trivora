'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Calendar, CheckCircle, Phone, Users, Warning, WhatsappLogo } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { PROPERTY_POLICIES } from '@/src/data/policies';
import { api, QuoteResponse } from '@/src/lib/api';
import { formatInr, formatInrExact, formatRangeDisplay } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';

function BookContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const roomId = sp.get('roomId') || sp.get('roomSlug') || 'standard-garden-view';
  const ratePlan = sp.get('ratePlan') || 'breakfast';
  const checkIn = sp.get('checkIn') || '';
  const checkOut = sp.get('checkOut') || '';
  const adults = Number(sp.get('adults')) || 2;
  const children = Number(sp.get('children')) || 0;
  const roomsCount = Math.max(1, Number(sp.get('rooms')) || 1);

  const [quoteData, setQuoteData] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);

  const [guestName, setGuestName] = useState<string | null>(null);
  const [guestPhone, setGuestPhone] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState<string | null>(null);
  const [guestCount, setGuestCount] = useState(adults);
  const [guestGstNumber, setGuestGstNumber] = useState<string | null>(null);
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const effectiveName = guestName ?? user?.name ?? '';
  const effectivePhone = guestPhone ?? user?.phone ?? '';
  const effectiveEmail = guestEmail ?? user?.email ?? '';
  const effectiveGst = guestGstNumber ?? user?.gstNumber ?? '';

  useEffect(() => {
    document.title = `Complete your booking | ${SITE_CONFIG.hotelName}`;
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      const target = `/book?${sp.toString()}`;
      router.replace(`/signin?redirect=${encodeURIComponent(target)}`);
    }
  }, [authLoading, user, router, sp]);

  useEffect(() => {
    if (!checkIn || !checkOut) {
      return;
    }

    let active = true;
    const t = setTimeout(() => {
      if (!active) return;
      setLoadingQuote(true);
      setQuoteError(null);

      api.bookings
        .quote({
          roomId,
          ratePlanId: ratePlan,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          roomsCount,
        })
        .then((q) => {
          if (active) setQuoteData(q);
        })
        .catch((err) => {
          if (active) setQuoteError(err instanceof Error ? err.message : 'Unable to fetch room quote.');
        })
        .finally(() => {
          if (active) setLoadingQuote(false);
        });
    }, 0);

    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [roomId, ratePlan, checkIn, checkOut, roomsCount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteData) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await api.bookings.create({
        roomId: quoteData.room.id,
        ratePlanId: quoteData.ratePlan.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        roomsCount,
        adults: Math.max(1, guestCount),
        children,
        guestName: effectiveName.trim(),
        guestEmail: effectiveEmail.trim().toLowerCase(),
        guestPhone: effectivePhone.trim(),
        guestGstNumber: effectiveGst.trim() || null,
        specialRequests: specialRequests.trim() || null,
      });
      router.push(`/pay/${res.booking.id}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not create booking hold.');
      setSubmitting(false);
    }
  };

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#6B7280]">
        Checking your sign-in session...
      </div>
    );
  }

  const unavailable =
    quoteData && (quoteData.availability.isBlocked || quoteData.availability.availableUnits < roomsCount);

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-8 pb-28 md:pb-14 space-y-6">
      <Link
        href={`/properties/${SITE_CONFIG.propertySlug}?checkIn=${checkIn}&checkOut=${checkOut}#Rooms`}
        className="inline-flex items-center gap-2 text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px]"
      >
        <ArrowLeft weight="regular" className="w-4 h-4" />
        Back to {SITE_CONFIG.propertyName} rooms
      </Link>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">Complete your reservation</h1>
        <p className="text-sm text-[#6B7280] mt-1">
          {SITE_CONFIG.propertyName} • {SITE_CONFIG.locationLabel}
        </p>
      </div>

      {!checkIn || !checkOut ? (
        <div className="rounded-[20px] border border-[#FECACA] bg-[#FEF2F2] p-6 text-sm text-[#991B1B] space-y-3">
          <p>Missing check-in or check-out dates. Please select dates on the property page.</p>
          <Link href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`} className="btn-primary-yellow px-5 py-2.5 inline-flex">
            Choose dates &amp; room
          </Link>
        </div>
      ) : loadingQuote ? (
        <div className="rounded-[20px] border border-[#E5E7EB] p-8 text-center text-sm text-[#6B7280]">
          Calculating live room availability &amp; GST breakdown...
        </div>
      ) : quoteError || !quoteData ? (
        <div className="rounded-[20px] border border-[#FECACA] bg-[#FEF2F2] p-6 text-sm text-[#991B1B] space-y-3">
          <p>{quoteError || 'Unable to load room quote.'}</p>
          <Link href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`} className="btn-primary-yellow px-5 py-2.5 inline-flex">
            Choose dates &amp; room
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} id="booking-form" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Guest Form */}
          <div className="lg:col-span-7 space-y-5">
            {unavailable && (
              <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 flex items-start gap-2.5 text-sm text-[#991B1B]">
                <Warning weight="regular" className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">This room is not available for the selected dates.</p>
                  <p className="text-xs mt-0.5">
                    {quoteData.availability.isBlocked
                      ? 'Selected dates are blocked.'
                      : 'The last available unit is already booked or held for these dates.'}
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div role="alert" className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
                {submitError}
              </div>
            )}

            <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#1A1A1A]">Guest details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-semibold text-[#1A1A1A]">
                  Full guest name *
                  <input
                    suppressHydrationWarning
                    required
                    type="text"
                    value={effectiveName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name as per Govt ID"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#1A1A1A]">
                  Mobile / WhatsApp number *
                  <input
                    suppressHydrationWarning
                    required
                    type="tel"
                    value={effectivePhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="98450 00000"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#1A1A1A]">
                  Email address *
                  <input
                    suppressHydrationWarning
                    required
                    type="email"
                    value={effectiveEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#1A1A1A]">
                  Number of adult guests (max {quoteData.room.maxSleeps * roomsCount}) *
                  <input
                    suppressHydrationWarning
                    required
                    type="number"
                    min={1}
                    max={quoteData.room.maxSleeps * roomsCount}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#1A1A1A]">
                Guest GSTIN (optional, for B2B Tax Invoice)
                <input
                  suppressHydrationWarning
                  type="text"
                  value={effectiveGst}
                  onChange={(e) => setGuestGstNumber(e.target.value.toUpperCase())}
                  placeholder="Optional 15-character GSTIN"
                  maxLength={20}
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal uppercase"
                />
              </label>

              <label className="block text-xs font-semibold text-[#1A1A1A]">
                Special requests (airport transfer, arrival time, extra bed enquiry)
                <textarea
                  suppressHydrationWarning
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Expected arrival time between 12:00 PM and 11:00 PM..."
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-sm font-normal"
                />
              </label>
            </div>

            <div className="rounded-[20px] border border-[#E5E7EB] bg-[#FAFAFA] p-5 text-xs text-[#374151] space-y-1.5">
              <p className="font-bold text-[#1A1A1A]">Important Property Policies</p>
              <p>• Check-in: {PROPERTY_POLICIES.checkIn} | Check-out: {PROPERTY_POLICIES.checkOut}</p>
              <p>• {quoteData.ratePlan.cancellationPolicy}</p>
              <p>• {PROPERTY_POLICIES.taxAnnouncement}</p>
            </div>
          </div>

          {/* Right: Price Breakup & Submit */}
          <aside className="lg:col-span-5 rounded-[20px] border border-[#E6C79C] bg-white p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
            <div>
              <span className="inline-block rounded-full bg-[#FFF8E1] border border-[#E6C79C] text-[#1A1A1A] text-[11px] font-bold px-3 py-0.5">
                {quoteData.ratePlan.name}
              </span>
              <h2 className="text-xl font-bold text-[#1A1A1A] mt-2">{quoteData.room.name}</h2>
              <p className="text-xs text-[#6B7280]">{quoteData.room.sizeLabel} • Max {quoteData.room.maxSleeps} adults/room</p>
            </div>

            <div className="border-y border-[#E5E7EB] py-3 space-y-1.5 text-xs text-[#374151]">
              <p className="flex items-center gap-2">
                <Calendar weight="regular" className="w-4 h-4 text-[#6B7280]" />
                <span>
                  {formatRangeDisplay(checkIn, checkOut)} ({quoteData.quote.nights}{' '}
                  {quoteData.quote.nights === 1 ? 'night' : 'nights'})
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Users weight="regular" className="w-4 h-4 text-[#6B7280]" />
                <span>
                  {guestCount + children} guest(s) • {roomsCount} {roomsCount === 1 ? 'room' : 'rooms'}
                </span>
              </p>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#374151]">
                <span>
                  {formatInr(quoteData.quote.averageNightlyInr)} × {quoteData.quote.nights} nights
                  {roomsCount > 1 ? ` × ${roomsCount} rooms` : ''}
                </span>
                <span className="font-medium">{formatInrExact(quoteData.quote.taxablePaise / 100)}</span>
              </div>
              <div className="flex justify-between text-[#374151]">
                <span>Taxable amount</span>
                <span>{formatInrExact(quoteData.quote.taxablePaise / 100)}</span>
              </div>
              <div className="flex justify-between text-[#374151]">
                <span>CGST ({(quoteData.quote.cgstRateBps / 100).toFixed(1)}%)</span>
                <span>{formatInrExact(quoteData.quote.cgstPaise / 100)}</span>
              </div>
              <div className="flex justify-between text-[#374151]">
                <span>SGST ({(quoteData.quote.sgstRateBps / 100).toFixed(1)}%)</span>
                <span>{formatInrExact(quoteData.quote.sgstPaise / 100)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#6B7280]">
                <span>Round-off</span>
                <span>
                  {quoteData.quote.roundOffPaise === 0
                    ? '₹0.00'
                    : `${quoteData.quote.roundOffPaise > 0 ? '+' : '-'}${formatInrExact(
                        Math.abs(quoteData.quote.roundOffPaise) / 100
                      )}`}
                </span>
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] flex justify-between items-baseline">
                <div>
                  <p className="text-base font-bold text-[#1A1A1A]">Total with taxes</p>
                  <p className="text-[11px] text-[#6B7280]">
                    Pay now ({quoteData.quote.payNowPercent}%): {formatInr(quoteData.quote.amountDueNowInr)}
                  </p>
                </div>
                <span className="text-2xl font-bold text-[#168A4A]">
                  {formatInr(quoteData.quote.grandTotalInr)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || Boolean(unavailable)}
              className="btn-primary-yellow w-full py-3.5 text-base cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle weight="regular" className="w-5 h-5" />
              <span>{submitting ? 'Creating hold...' : 'Continue to payment'}</span>
            </button>
          </aside>
        </form>
      )}

      {/* Mobile Sticky Action Bar */}
      {quoteData && !loadingQuote && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-2">
          <div>
            <p className="text-base font-bold text-[#168A4A]">
              {formatInr(quoteData.quote.grandTotalInr)}
            </p>
            <p className="text-[11px] text-[#6B7280]">Total incl. {quoteData.quote.gstRatePct}% GST</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={SITE_CONFIG.phoneHref}
              aria-label="Call property"
              className="w-11 h-11 rounded-full border border-[#D1D5DB] bg-white inline-flex items-center justify-center text-[#1A1A1A]"
            >
              <Phone weight="regular" className="w-5 h-5" />
            </a>
            <a
              href={SITE_CONFIG.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp property"
              className="w-11 h-11 rounded-full border border-[#D1D5DB] bg-white inline-flex items-center justify-center text-[#168A4A]"
            >
              <WhatsappLogo weight="regular" className="w-5 h-5" />
            </a>
            <button
              type="submit"
              form="booking-form"
              disabled={submitting || Boolean(unavailable)}
              className="btn-primary-yellow px-4 py-2.5 text-xs sm:text-sm cursor-pointer"
            >
              {submitting ? 'Holding...' : 'Continue to payment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12 text-sm text-[#6B7280]">Loading booking checkout...</div>}>
      <BookContent />
    </Suspense>
  );
}
