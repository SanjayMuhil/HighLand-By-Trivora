'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Airplane,
  Car,
  Cigarette,
  Clock,
  ForkKnife,
  MapPin,
  Martini,
  PawPrint,
  Wheelchair,
  WifiHigh,
  X,
} from '@phosphor-icons/react';
import { DETAILS_MODAL_PHOTO_CARDS } from '@/src/data/images';
import { PROPERTY_POLICIES } from '@/src/data/policies';
import { PropertyData } from '@/src/data/rooms';
import { SafeImage } from '../SafeImage';

function GroupIcon({
  icon,
}: {
  icon: 'martini' | 'forkknife' | 'wheelchair' | 'cigarette' | 'clock' | 'pawprint' | 'airplane' | 'car' | 'wifi';
}) {
  const cls = 'w-5 h-5 text-[#374151] shrink-0 mt-0.5';
  switch (icon) {
    case 'martini':
      return <Martini weight="regular" className={cls} />;
    case 'forkknife':
      return <ForkKnife weight="regular" className={cls} />;
    case 'wheelchair':
      return <Wheelchair weight="regular" className={cls} />;
    case 'cigarette':
      return <Cigarette weight="regular" className={cls} />;
    case 'clock':
      return <Clock weight="regular" className={cls} />;
    case 'pawprint':
      return <PawPrint weight="regular" className={cls} />;
    case 'airplane':
      return <Airplane weight="regular" className={cls} />;
    case 'car':
      return <Car weight="regular" className={cls} />;
    default:
      return <WifiHigh weight="regular" className={cls} />;
  }
}

export function DetailsFeesModal({
  open,
  onClose,
  property,
  onAskPreset,
}: {
  open: boolean;
  onClose: () => void;
  property: PropertyData;
  onAskPreset: (question: string) => void;
}) {
  const [tab, setTab] = useState<'Amenities' | 'Fees' | 'About'>('Amenities');
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = dialogRef.current;

    const getFocusables = () =>
      el
        ? Array.from(
            el.querySelectorAll<HTMLElement>(
              'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    getFocusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusables();
        if (items.length === 0) return;
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items[items.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center md:p-6">
      <div onClick={onClose} className="fixed inset-0 bg-black/50" />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="details-modal-title"
        className="relative z-10 w-screen h-[100dvh] md:w-[min(1100px,94vw)] md:h-auto md:max-h-[90vh] bg-white rounded-none md:rounded-[20px] shadow-2xl border border-[#E5E7EB] flex flex-col overflow-hidden"
      >
        <div className="sticky top-0 z-10 bg-white px-4 sm:px-6 pt-3 pb-0 border-b border-[#E5E7EB]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details modal"
            className="absolute top-2.5 right-3 md:left-3 md:right-auto w-11 h-11 rounded-full inline-flex items-center justify-center text-[#1A1A1A] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X weight="regular" className="w-5 h-5" />
          </button>

          <h2 id="details-modal-title" className="sr-only">
            Property details, amenities and fees for {property.propertyName}
          </h2>

          <div role="tablist" className="flex items-center justify-center gap-6 pt-1">
            {(['Amenities', 'Fees', 'About'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`pb-3.5 pt-2 text-sm font-semibold border-b-2 transition-colors min-h-[44px] cursor-pointer ${
                  tab === t
                    ? 'border-[#FFC83D] text-[#1A1A1A]'
                    : 'border-transparent text-[#6B7280] hover:text-[#1A1A1A]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-7">
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
            {DETAILS_MODAL_PHOTO_CARDS.map((card) => (
              <div
                key={card.label}
                className="relative shrink-0 w-[220px] sm:w-[240px] h-[160px] sm:h-[170px] rounded-2xl overflow-hidden bg-[#F3F4F6]"
              >
                <SafeImage
                  src={card.image}
                  alt={`${property.propertyName} ${card.label}, Munnar`}
                  fallbackTitle={card.label}
                  fill
                  sizes="240px"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-14 bg-black/60" />
                <span className="absolute bottom-3 left-3.5 text-sm font-bold text-white">
                  {card.label}
                </span>
                <span className="absolute bottom-3 right-3 rounded-full bg-black/70 text-white text-xs font-semibold px-2.5 py-0.5">
                  {card.count}
                </span>
              </div>
            ))}
          </div>

          {tab === 'Amenities' && (
            <div className="space-y-5">
              <h3 className="text-xl font-bold text-[#1A1A1A]">Facilities &amp; Amenities</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {property.amenityGroups.map((group) => (
                  <div
                    key={group.groupTitle}
                    className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-3"
                  >
                    <h4 className="text-base font-bold text-[#1A1A1A]">{group.groupTitle}</h4>
                    <div className="space-y-3">
                      {group.items.map((item) => (
                        <div key={item.name} className="flex items-start gap-2.5">
                          <GroupIcon icon={item.icon} />
                          <div>
                            <p className="text-sm font-bold text-[#1A1A1A]">{item.name}</p>
                            <p className="text-sm text-[#6B7280] mt-0.5 leading-relaxed">{item.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'Fees' && (
            <div className="space-y-4 text-sm sm:text-base text-[#374151]">
              <h3 className="text-xl font-bold text-[#1A1A1A]">Policies, Taxes &amp; Fees</h3>
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-2">
                <p>
                  <strong>Check-in:</strong> {PROPERTY_POLICIES.checkIn}
                </p>
                <p>
                  <strong>Check-out:</strong> {PROPERTY_POLICIES.checkOut}
                </p>
                <p>
                  <strong>Group reservations:</strong> {PROPERTY_POLICIES.groupBookingPolicy}
                </p>
                <p>
                  <strong>Extra beds:</strong> {PROPERTY_POLICIES.childrenAndExtraBeds}
                </p>
                <p>
                  <strong>Airport transfer:</strong> Additional charges may apply; to request, call{' '}
                  {property.bookingsPhone}.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6C79C] bg-[#FFF8E1] p-4 space-y-1.5">
                <p className="font-bold text-[#1A1A1A]">GST &amp; Tax Announcement</p>
                <p>
                  Room rates up to ₹7,500/night: 5% GST (CGST 2.5% + SGST 2.5%). Above ₹7,500/night:
                  18% GST (CGST 9% + SGST 9%).
                </p>
                <p className="text-xs text-[#374151]">{PROPERTY_POLICIES.taxAnnouncement}</p>
              </div>
            </div>
          )}

          {tab === 'About' && (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-[#1A1A1A]">About {property.propertyName}</h3>
              <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                {property.longDescription}
              </p>
              <p className="text-xs text-[#6B7280] flex items-start gap-2 pt-1">
                <MapPin weight="regular" className="w-4 h-4 shrink-0 mt-0.5 text-[#168A4A]" />
                <span>{property.address}</span>
              </p>
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 py-4 border-t border-[#E5E7EB] bg-[#FAFAFA] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAskPreset('');
            }}
            className="btn-primary-yellow px-4 py-2 text-xs sm:text-sm cursor-pointer"
          >
            Ask anything
          </button>
          {[
            'When is check-in?',
            'Are airport transfers available?',
            'Are pets allowed?',
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                onClose();
                onAskPreset(q);
              }}
              className="btn-secondary-outline px-3.5 py-2 text-xs text-[#374151] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
