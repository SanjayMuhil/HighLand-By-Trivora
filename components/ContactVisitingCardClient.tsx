'use client';

import React, { useState } from 'react';
import {
  Airplane,
  Bus,
  DownloadSimple,
  Envelope,
  FirstAid,
  MapPin,
  Mountains,
  Phone,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { HIGHLAND_PROPERTY } from '@/src/data/rooms';
import { Button } from '@/components/Button';
import { LogoMark } from '@/components/Logo';
import { SafeImage } from '@/components/SafeImage';

export function ContactVisitingCardClient() {
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [dates, setDates] = useState('');
  const [inquiry, setInquiry] = useState('');

  const handleSaveVcf = () => {
    const vcf = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${SITE_CONFIG.propertyName} by Trivora`,
      `ORG:${SITE_CONFIG.brandName}`,
      `TEL;TYPE=CELL,VOICE:+91${SITE_CONFIG.bookingsPhone}`,
      `TEL;TYPE=WORK,VOICE:+91${SITE_CONFIG.otherContact}`,
      `EMAIL:${SITE_CONFIG.email}`,
      `ADR;TYPE=WORK:;;Virijapara, Mankulam;Munnar;Kerala;685565;India`,
      `URL:${SITE_CONFIG.googleMapsUrl}`,
      'END:VCARD',
    ].join('\r\n');

    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HIGHLAND-By-Trivora.vcf';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleWhatsAppForm = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = encodeURIComponent(
      `Namaste ${SITE_CONFIG.propertyName} Team!\nName: ${guestName.trim()}\nPhone: ${guestPhone.trim()}\nPreferred dates: ${dates.trim() || 'Flexible'}\nMessage: ${inquiry.trim()}`
    );
    window.open(`${SITE_CONFIG.whatsappHref}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-[1140px] mx-auto px-4 md:px-6 py-10 md:py-14 space-y-12">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-[38px] font-bold text-[#1A1A1A]">Contact {SITE_CONFIG.propertyName}</h1>
        <p className="text-base text-[#6B7280]">
          Reach our 24-hour desk in Virijapara, Mankulam, Munnar for direct bookings, airport pickups, and arrival help.
        </p>
      </header>

      {/* Split Visiting Card */}
      <section
        aria-label="HIGHLAND Visiting Card"
        className="rounded-[24px] border border-[#E6C79C] bg-white shadow-[0_14px_45px_rgba(26,26,26,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        <div className="relative lg:col-span-5 min-h-[260px] lg:min-h-[380px] bg-[#1F2937]">
          <SafeImage
            src={SITE_CONFIG.heroMedia.posterUrl}
            alt={`${SITE_CONFIG.propertyName}, Virijapara, Mankulam, Munnar`}
            fallbackTitle={SITE_CONFIG.propertyName}
            fill
            sizes="(max-width: 1024px) 100vw, 480px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFC83D]">
              Mankulam • Munnar
            </p>
            <p className="text-2xl font-bold leading-tight mt-0.5">{SITE_CONFIG.propertyName}</p>
            <p className="text-sm text-white/90">by Trivora</p>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-[#F3F4F6] pb-4">
              <div className="flex items-center gap-3">
                <LogoMark size={44} />
                <div>
                  <h2 className="text-xl font-bold text-[#1A1A1A] leading-tight">
                    {SITE_CONFIG.propertyName}
                  </h2>
                  <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                    by Trivora
                  </p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={handleSaveVcf}>
                <DownloadSimple weight="regular" className="w-4 h-4" />
                Save contact
              </Button>
            </div>

            <div className="space-y-3 text-sm text-[#374151]">
              <p className="flex items-start gap-3">
                <MapPin weight="regular" className="w-5 h-5 text-[#168A4A] shrink-0 mt-0.5" />
                <span>{SITE_CONFIG.address}</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone weight="regular" className="w-5 h-5 text-[#1A1A1A] shrink-0" />
                <span>
                  <strong className="text-[#1A1A1A]">Bookings:</strong> {SITE_CONFIG.bookingsPhone} •{' '}
                  <strong className="text-[#1A1A1A]">Other:</strong> {SITE_CONFIG.otherContact}
                </span>
              </p>
              <p className="flex items-center gap-3">
                <WhatsappLogo weight="regular" className="w-5 h-5 text-[#168A4A] shrink-0" />
                <span>WhatsApp Desk: +{SITE_CONFIG.whatsapp} (24-hour response)</span>
              </p>
              <p className="flex items-center gap-3">
                <Envelope weight="regular" className="w-5 h-5 text-[#1A1A1A] shrink-0" />
                <span>{SITE_CONFIG.email}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <a
              href={SITE_CONFIG.phoneHref}
              className="btn-primary-yellow px-5 min-h-[44px] inline-flex items-center gap-2 text-sm"
            >
              <Phone weight="regular" className="w-4 h-4" />
              Call
            </a>
            <a
              href={SITE_CONFIG.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 rounded-full bg-[#168A4A] hover:bg-[#12733D] text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <WhatsappLogo weight="regular" className="w-4 h-4" />
              WhatsApp
            </a>
            <a
              href={`mailto:${SITE_CONFIG.email}`}
              className="btn-secondary-outline px-5 min-h-[44px] inline-flex items-center gap-2 text-sm"
            >
              <Envelope weight="regular" className="w-4 h-4" />
              Email
            </a>
            <a
              href={SITE_CONFIG.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary-outline px-5 min-h-[44px] inline-flex items-center gap-2 text-sm"
            >
              <MapPin weight="regular" className="w-4 h-4" />
              Get directions
            </a>
          </div>
        </div>
      </section>

      {/* How to reach us */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-[#1A1A1A]">How to reach us</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <p className="font-bold text-[#1A1A1A] flex items-center gap-2">
              <Airplane weight="regular" className="w-5 h-5 text-[#168A4A]" />
              Airports
            </p>
            <ul className="space-y-1 text-sm text-[#374151]">
              {HIGHLAND_PROPERTY.airports.map((a) => (
                <li key={a.name}>
                  {a.name}: <strong>{a.distance}</strong>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#6B7280]">
              Airport pickups arranged on request (additional charges may apply).
            </p>
          </div>

          <div className="rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <p className="font-bold text-[#1A1A1A] flex items-center gap-2">
              <Bus weight="regular" className="w-5 h-5 text-[#168A4A]" />
              Public transport
            </p>
            <ul className="space-y-1 text-sm text-[#374151]">
              {HIGHLAND_PROPERTY.publicTransport.map((t) => (
                <li key={t.name}>
                  {t.name}: <strong>{t.distance}</strong>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#6B7280]">
              Direct road access through Bison Valley / Mankulam ghat route.
            </p>
          </div>

          <div className="rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <p className="font-bold text-[#1A1A1A] flex items-center gap-2">
              <MapPin weight="regular" className="w-5 h-5 text-[#168A4A]" />
              Driving &amp; Check-in
            </p>
            <p className="text-sm text-[#374151]">
              Free on-site car parking available. Check-in from 12:00 PM to 11:00 PM with 24-hour front desk support.
            </p>
          </div>
        </div>
      </section>

      {/* Nearby places */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold text-[#1A1A1A]">Nearby places</h2>
          <span className="text-xs text-[#6B7280]">{HIGHLAND_PROPERTY.distanceFootnote}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {HIGHLAND_PROPERTY.closestLandmarks.map((place) => {
            const isHospital = place.name.toLowerCase().includes('hospital');
            return (
              <div
                key={place.name}
                className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  {isHospital ? (
                    <FirstAid weight="regular" className="w-5 h-5 text-[#DC2626] shrink-0" />
                  ) : (
                    <Mountains weight="regular" className="w-5 h-5 text-[#168A4A] shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-[#1A1A1A]">{place.name}</span>
                </div>
                <span className="rounded-full bg-[#FAFAFA] border border-[#E5E7EB] px-2.5 py-1 text-xs font-bold text-[#374151] shrink-0">
                  {place.distance}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Send us a message -> WhatsApp */}
      <section className="rounded-[20px] border border-[#E5E7EB] bg-[#FAFAFA] p-6 sm:p-8">
        <h2 className="text-2xl font-bold text-[#1A1A1A]">Send us a message</h2>
        <p className="text-sm text-[#6B7280] mt-1">
          Submit your question and it will open directly in WhatsApp (+{SITE_CONFIG.whatsapp}) for immediate response.
        </p>

        <form onSubmit={handleWhatsAppForm} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Your name
            <input
              suppressHydrationWarning
              required
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Ananya Sharma"
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] bg-white px-3.5 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Mobile number
            <input
              suppressHydrationWarning
              required
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="+91 98450 00000"
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] bg-white px-3.5 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-semibold text-[#1A1A1A] md:col-span-2">
            Check-in / Check-out dates (optional)
            <input
              suppressHydrationWarning
              type="text"
              value={dates}
              onChange={(e) => setDates(e.target.value)}
              placeholder="e.g., 14 Jan – 16 Jan"
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] bg-white px-3.5 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-semibold text-[#1A1A1A] md:col-span-2">
            Message
            <textarea
              suppressHydrationWarning
              required
              rows={3}
              value={inquiry}
              onChange={(e) => setInquiry(e.target.value)}
              placeholder="Ask about rooms, early check-in, Cochin/Coimbatore pickup, or group stays..."
              className="mt-1 w-full rounded-xl border border-[#D1D5DB] bg-white p-3.5 text-sm font-normal"
            />
          </label>
          <div className="md:col-span-2">
            <Button type="submit" variant="primary">
              <WhatsappLogo weight="regular" className="w-4 h-4" />
              Message HIGHLAND on WhatsApp
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
