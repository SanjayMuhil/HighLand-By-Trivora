'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Airplane,
  ArrowLeft,
  Baby,
  Bathtub,
  Bed,
  Calendar,
  Camera,
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  Cigarette,
  Clock,
  CreditCard,
  Heart,
  MapPin,
  Martini,
  PawPrint,
  Phone,
  Question,
  ShareNetwork,
  ShieldCheck,
  Snowflake,
  TrendDown,
  Users,
  WhatsappLogo,
  Wheelchair,
  WifiHigh,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { PROPERTY_ACCESSIBILITY } from '@/src/data/accessibility';
import { PROPERTY_POLICIES } from '@/src/data/policies';
import { PropertyData, PropertyHighlight, RatePlanOption, RoomOption } from '@/src/data/rooms';
import { api, DemoRoomAmenities, subscribeDemoStoreChange } from '@/src/lib/api';
import {
  addDays,
  calculateGstQuote,
  defaultStay,
  formatInr,
  formatInrPerNight,
  formatMonthDay,
  ratingLabel,
} from '@/src/utils/dateAndPrice';
import { RoomSearchTravelerConfig } from '@/lib/types';
import Link from 'next/link';
import { useAuth } from '../AuthProvider';
import { Button } from '../Button';
import { CalendarRangePicker } from '../CalendarRangePicker';
import { SafeImage } from '../SafeImage';
import { TravelersPopover } from '../TravelersPopover';
import { BentoGalleryModal } from './BentoGalleryModal';
import { DetailsFeesModal } from './DetailsFeesModal';
import { PropertyMap } from './PropertyMap';
import { ReviewsSection } from './ReviewsSection';

const TABS = [
  { id: 'Overview', label: 'Overview' },
  { id: 'About', label: 'About' },
  { id: 'Rooms', label: 'Rooms' },
  { id: 'Policies', label: 'Policies & fees' },
  { id: 'Accessibility', label: 'Accessibility' },
] as const;

function HighlightIcon({ icon }: { icon: PropertyHighlight['icon'] }) {
  const cls = 'w-5 h-5 text-[#1A1A1A]';
  switch (icon) {
    case 'airplane':
      return <Airplane weight="regular" className={cls} />;
    case 'clock':
      return <Clock weight="regular" className={cls} />;
    case 'snowflake':
      return <Snowflake weight="regular" className={cls} />;
    case 'martini':
      return <Martini weight="regular" className={cls} />;
    default:
      return <Cigarette weight="regular" className={cls} />;
  }
}

function answerFromPropertyData(question: string, property: PropertyData): string {
  const q = question.toLowerCase();
  if (q.includes('check-in') || q.includes('check in') || q.includes('check-out')) {
    return `Check-in is ${PROPERTY_POLICIES.checkIn} and check-out is ${PROPERTY_POLICIES.checkOut}. Front desk operates 24 hours.`;
  }
  if (q.includes('breakfast')) {
    return 'Each of our 5 room types offers both a "Breakfast included" rate plan and a "Room only" rate plan.';
  }
  if (q.includes('airport')) {
    return `Cochin International Airport (COK) is 56.8 km and Coimbatore International Airport (CJB) is 101.4 km (straight-line distance). Airport transfer is available (additional charges may apply; call ${property.bookingsPhone}).`;
  }
  if (q.includes('pet')) return PROPERTY_POLICIES.pets;
  if (q.includes('bed')) return PROPERTY_POLICIES.childrenAndExtraBeds;
  if (q.includes('restaurant') || q.includes('dining') || q.includes('food')) {
    return 'Restaurants are available on-site along with Breakfast included rate plans.';
  }
  return `${property.propertyName}, Virijapara, Mankulam, Munnar: 24-hour front desk, free Wi-Fi, AC, on-site car parking, and airport transfer assistance. Call ${property.bookingsPhone} or WhatsApp +${property.whatsapp}.`;
}

function RoomPhotoSlider({ images, roomName }: { images: string[]; roomName: string }) {
  const [idx, setIdx] = useState(0);
  const count = images.length || 1;
  return (
    <div className="relative h-56 sm:h-full min-h-[220px] w-full rounded-xl overflow-hidden bg-[#F3F4F6]">
      <SafeImage
        src={images[idx] || images[0]}
        alt={`${SITE_CONFIG.propertyName} ${roomName}, Munnar`}
        fallbackTitle={roomName}
        fill
        loading="lazy"
        sizes="(max-width: 768px) 100vw, 320px"
        className="object-cover"
      />
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous room photo"
            onClick={() => setIdx((i) => (i - 1 + count) % count)}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <CaretLeft weight="regular" className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next room photo"
            onClick={() => setIdx((i) => (i + 1) % count)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <CaretRight weight="regular" className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
}

interface LiveRoomAvailability {
  slug: string;
  id: string;
  name: string;
  description: string;
  maxSleeps: number;
  bathroomCount: number;
  sizeLabel: string;
  images: string[];
  amenities: DemoRoomAmenities;
  showOnWebsite: boolean;
  inventory: number;
  availableUnits: number;
  isBlocked: boolean;
  ratePlans: Array<{
    id: string;
    code: string;
    weekdayPriceInr: number;
    weekendPriceInr: number;
    originalPriceInr?: number | null;
    cancellationPolicy: string;
  }>;
}

export function PropertyDetailsClient({
  property,
  initialCheckIn,
  initialCheckOut,
  initialAdults,
  initialChildren,
  initialRooms,
  initialRatePlan,
  initialRoomType,
}: {
  property: PropertyData;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialAdults: number;
  initialChildren: number;
  initialRooms: number;
  initialRatePlan?: string;
  initialRoomType?: string;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [checkIn, setCheckIn] = useState(initialCheckIn || '2026-12-07');
  const [checkOut, setCheckOut] = useState(initialCheckOut || '2026-12-13');
  const [datesReady, setDatesReady] = useState(Boolean(initialCheckIn && initialCheckOut));

  // Always open Property Details at the top (PART 6.1)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!initialCheckIn || !initialCheckOut) {
        const stay = defaultStay();
        setCheckIn(stay.checkIn);
        setCheckOut(stay.checkOut);
      }
      setDatesReady(true);
    }, 0);
    return () => clearTimeout(t);
  }, [initialCheckIn, initialCheckOut]);
  const [travelerRooms, setTravelerRooms] = useState<RoomSearchTravelerConfig[]>(() => {
    const count = Math.max(1, initialRooms);
    return Array.from({ length: count }, (_, i) => ({
      adults: i === 0 ? Math.min(2, Math.max(1, initialAdults)) : 2,
      childrenAges: i === 0 ? Array.from({ length: Math.min(2, initialChildren) }, () => 6) : [],
    }));
  });

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [travelersOpen, setTravelersOpen] = useState(false);
  const [planFilter, setPlanFilter] = useState<'all' | 'breakfast' | 'room_only'>(
    initialRatePlan === 'room_only' || initialRatePlan === 'breakfast' ? initialRatePlan : 'all'
  );

  const [activeTab, setActiveTab] = useState<string>('Overview');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const saveTargetSlug = initialRoomType || property.slug;
  const [saved, setSaved] = useState(false);
  const [saveToast, setSaveToast] = useState<'saved' | 'removed' | null>(null);
  const [shareToast, setShareToast] = useState(false);

  const [askInput, setAskInput] = useState('');
  const [askHistory, setAskHistory] = useState<Array<{ q: string; a: string }>>([]);
  const askInputRef = useRef<HTMLInputElement>(null);

  const [liveAvailMap, setLiveAvailMap] = useState<Record<string, LiveRoomAvailability>>({});
  const [showOriginalPrice, setShowOriginalPrice] = useState(false);

  const safeCheckOut = checkOut > checkIn ? checkOut : addDays(checkIn, 1);

  // Fetch live demo/backend availability & rates for selected dates and subscribe to updates
  useEffect(() => {
    if (!datesReady) return;
    let active = true;
    const loadAvailability = () => {
      api.rooms
        .getPropertyDetails({
          slug: property.slug,
          checkIn,
          checkOut: safeCheckOut,
        })
        .then((data) => {
          if (!active || !data?.rooms) return;
          const map: Record<string, LiveRoomAvailability> = {};
          for (const r of data.rooms) {
            map[r.slug] = r;
          }
          setLiveAvailMap(map);
          if (typeof data.settings?.showOriginalPrice === 'boolean') {
            setShowOriginalPrice(data.settings.showOriginalPrice);
          }
        })
        .catch(() => {});
    };

    loadAvailability();
    const unsub = subscribeDemoStoreChange(loadAvailability);
    return () => {
      active = false;
      unsub();
    };
  }, [datesReady, property.slug, checkIn, safeCheckOut]);

  useEffect(() => {
    let active = true;
    const sync = () => {
      api.saved
        .list()
        .then((res) => {
          if (active) setSaved(res.slugs.includes(saveTargetSlug));
        })
        .catch(() => {});
    };
    const timer = setTimeout(sync, 0);
    const unsub = subscribeDemoStoreChange(sync);
    return () => {
      active = false;
      clearTimeout(timer);
      unsub();
    };
  }, [saveTargetSlug]);

  const handleToggleSave = async () => {
    try {
      const res = await api.saved.toggle(saveTargetSlug);
      setSaved(res.saved);
      setSaveToast(res.saved ? 'saved' : 'removed');
      setTimeout(() => setSaveToast(null), 3200);
    } catch {
      // ignore transient
    }
  };

  useEffect(() => {
    const ids = TABS.map((t) => t.id);
    const onScroll = () => {
      const offset = 155;
      for (let i = ids.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(ids[i]);
        if (el && el.getBoundingClientRect().top <= offset) {
          setActiveTab(ids[i]);
          return;
        }
      }
      setActiveTab('Overview');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const totalAdults = travelerRooms.reduce((s, r) => s + r.adults, 0);
  const totalChildren = travelerRooms.reduce((s, r) => s + r.childrenAges.length, 0);
  const totalTravelers = totalAdults + totalChildren;

  const sampleQuote = calculateGstQuote({
    nightlyRateInr: property.roomTypes[0].ratePlans[0].weekdayPrice,
    weekendRateInr: property.roomTypes[0].ratePlans[0].weekendPrice,
    checkInIso: checkIn,
    checkOutIso: safeCheckOut,
    roomsCount: travelerRooms.length,
  });

  const handleReserve = (room: RoomOption, plan: RatePlanOption) => {
    const liveRoom = liveAvailMap[room.slug];
    const targetRoomId = liveRoom?.id || room.id;
    const params = new URLSearchParams({
      roomId: targetRoomId,
      roomSlug: room.slug,
      ratePlan: plan.code,
      checkIn,
      checkOut: safeCheckOut,
      adults: String(totalAdults),
      children: String(totalChildren),
      rooms: String(travelerRooms.length),
    });
    const bookUrl = `/book?${params.toString()}`;
    if (!user) {
      router.push(`/signin?redirect=${encodeURIComponent(bookUrl)}`);
      return;
    }
    router.push(bookUrl);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: property.propertyName, url });
        return;
      } catch {
        // ignore cancel
      }
    }
    await navigator.clipboard?.writeText(url);
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2200);
  };

  const handleAsk = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const answer = answerFromPropertyData(trimmed, property);
    setAskHistory((prev) => [...prev, { q: trimmed, a: answer }]);
    setAskInput('');
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const waUrl = `https://wa.me/${property.whatsapp}?text=${encodeURIComponent(
    `Namaste! I have an enquiry regarding ${property.propertyName} (${checkIn} to ${safeCheckOut}).`
  )}`;

  const bentoMain = property.images[0];
  const bentoFour = property.images.slice(1, 5);
  const allGalleryUrls = property.images.map((i) => i.url);

  return (
    <div className="bg-white pb-28 md:pb-16">
      {/* 1. HERO BENTO GALLERY */}
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 pt-5">
        <div className="relative rounded-[20px] overflow-hidden bg-[#F3F4F6]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[4px] h-[280px] sm:h-[360px] lg:h-[420px]">
            <button
              type="button"
              onClick={() => {
                setGalleryIndex(0);
                setGalleryOpen(true);
              }}
              aria-label="Open full photo gallery"
              className="relative w-full h-full overflow-hidden group cursor-pointer"
            >
              <SafeImage
                src={bentoMain.url}
                alt={bentoMain.alt}
                fallbackTitle={property.propertyName}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>

            <div className="hidden md:grid grid-cols-2 grid-rows-2 gap-[4px] h-full">
              {bentoFour.map((imgItem, idx) => (
                <button
                  key={`${imgItem.url}-${idx}`}
                  type="button"
                  onClick={() => {
                    setGalleryIndex(idx + 1);
                    setGalleryOpen(true);
                  }}
                  aria-label={`View gallery photo ${idx + 2}`}
                  className="relative w-full h-full overflow-hidden group cursor-pointer"
                >
                  <SafeImage
                    src={imgItem.url}
                    alt={imgItem.alt}
                    fallbackTitle={property.propertyName}
                    fill
                    sizes="25vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="absolute top-3.5 left-3.5 w-11 h-11 rounded-full bg-white/95 hover:bg-white shadow-md inline-flex items-center justify-center text-[#1A1A1A] cursor-pointer"
          >
            <ArrowLeft weight="regular" className="w-5 h-5" />
          </button>

          <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] px-4 rounded-full bg-white/95 hover:bg-white shadow-md text-xs sm:text-sm font-semibold text-[#1A1A1A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShareNetwork weight="regular" className="w-4 h-4" />
              <span>{shareToast ? 'Link copied' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleSave}
              aria-pressed={saved}
              className="min-h-[44px] px-4 rounded-full bg-white/95 hover:bg-white shadow-md text-xs sm:text-sm font-semibold text-[#1A1A1A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Heart
                weight={saved ? 'fill' : 'regular'}
                className={`w-4 h-4 ${saved ? 'text-[#E11D48]' : ''}`}
              />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setGalleryIndex(0);
              setGalleryOpen(true);
            }}
            className="absolute bottom-3.5 right-3.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-black/75 hover:bg-black/85 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Camera weight="regular" className="w-4 h-4" />
            <span>{property.photoCountLabel}</span>
          </button>
        </div>
      </div>

      {/* 2. STICKY TAB BAR */}
      <div className="sticky top-[68px] z-30 bg-white border-b border-[#E5E7EB] mt-4">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => scrollTo(tab.id)}
                  className={`whitespace-nowrap py-3.5 text-sm border-b-2 transition-colors min-h-[48px] cursor-pointer ${
                    active
                      ? 'border-[#FFC83D] font-bold text-[#1A1A1A]'
                      : 'border-transparent font-medium text-[#6B7280] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0 py-2">
            <button
              type="button"
              onClick={() => scrollTo('Ask')}
              className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm cursor-pointer"
            >
              Ask
            </button>
            <button
              type="button"
              onClick={() => scrollTo('Rooms')}
              className="btn-primary-yellow px-5 py-2 text-xs sm:text-sm cursor-pointer"
            >
              Select a room
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 md:px-6 pt-8 space-y-12">
        {/* 3. OVERVIEW */}
        <section id="Overview" className="scroll-mt-36 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A] leading-tight">
                {property.propertyName}
              </h1>
              <p className="text-sm text-[#6B7280] mt-1">{property.address}</p>
            </div>

            <div>
              <button
                type="button"
                onClick={() => scrollTo('reviews')}
                className="inline-flex items-center gap-2 text-left cursor-pointer group"
              >
                <span className="rounded-lg bg-[#168A4A] text-white text-sm font-bold px-2.5 py-1">
                  {property.rating.toFixed(1)}
                </span>
                <span className="text-base font-bold text-[#1A1A1A]">{ratingLabel(property.rating)}</span>
                <span className="text-sm text-[#374151] underline underline-offset-4 group-hover:text-[#1A1A1A]">
                  {property.reviewCount} reviews
                </span>
              </button>

              <p className="mt-2 text-base font-semibold text-[#1A1A1A]">{property.tagline}</p>
              <p className="mt-2 text-sm sm:text-base text-[#374151] leading-relaxed">
                {property.shortDescription}
              </p>
            </div>

            {/* Highlights (exact 5 highlights from Part 4) */}
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-[#1A1A1A]">
                Highlights for your {sampleQuote.nights}-night stay
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {property.highlights.map((hl) => (
                  <div key={hl.title} className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] p-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF8E1] flex items-center justify-center shrink-0">
                      <HighlightIcon icon={hl.icon} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1A1A1A]">{hl.title}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{hl.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Facilities */}
            <div className="pt-2 space-y-3">
              <h2 className="text-lg font-bold text-[#1A1A1A]">Facilities</h2>
              <div className="flex flex-wrap gap-2">
                {property.facilities.map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFAFA] border border-[#E5E7EB] px-3.5 py-1.5 text-xs font-medium text-[#1A1A1A]"
                  >
                    <Check weight="regular" className="w-3.5 h-3.5 text-[#168A4A]" />
                    {chip}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setDetailsModalOpen(true)}
                className="text-sm font-medium text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px] cursor-pointer"
              >
                See all details and fees
              </button>
            </div>
          </div>

          {/* Right 35% (4 cols): Explore the area */}
          <aside className="lg:col-span-4 rounded-[16px] border border-[#E5E7EB] bg-white p-5 space-y-4">
            <h2 className="text-lg font-bold text-[#1A1A1A]">Explore the area</h2>

            <PropertyMap
              title={property.propertyName}
              address={property.address}
              altAddress={property.altAddress}
              googleMapsUrl={property.googleMapsUrl}
            />

            <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Closest landmarks</h3>
              <ul className="space-y-2">
                {property.closestLandmarks.map((place) => (
                  <li key={place.name} className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="font-medium text-[#1A1A1A]">{place.name}</span>
                    <span className="text-[#6B7280] shrink-0">{place.distance}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Airports</h3>
              <ul className="space-y-1.5">
                {property.airports.map((a) => (
                  <li key={a.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#374151]">{a.name}</span>
                    <span className="font-medium text-[#1A1A1A] shrink-0">{a.distance}</span>
                  </li>
                ))}
              </ul>

              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] pt-2">Public transport</h3>
              <ul className="space-y-1.5">
                {property.publicTransport.map((t) => (
                  <li key={t.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#374151]">{t.name}</span>
                    <span className="font-medium text-[#1A1A1A] shrink-0">{t.distance}</span>
                  </li>
                ))}
              </ul>

              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] pt-2">Hospital</h3>
              <ul className="space-y-1.5">
                {property.hospitals.map((h) => (
                  <li key={h.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#374151]">{h.name}</span>
                    <span className="font-medium text-[#1A1A1A] shrink-0">{h.distance}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-[11px] text-[#6B7280] leading-relaxed pt-2 border-t border-[#E5E7EB]">
              {property.distanceFootnote}
            </p>
          </aside>
        </section>

        {/* 4. QUESTIONS? JUST ASK */}
        <section id="Ask" className="scroll-mt-36 rounded-[20px] border border-[#E5E7EB] bg-[#FAFAFA] p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#1A1A1A] flex items-center gap-2">
                <Question weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
                <span>Questions? Just ask</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
                Answers from {property.propertyName}&apos;s property details. Bookings: {property.bookingsPhone}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:+91${property.bookingsPhone}`}
                className="btn-secondary-outline px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
              >
                <Phone weight="regular" className="w-4 h-4" />
                Call {property.bookingsPhone}
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#168A4A] hover:bg-[#12733D] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
              >
                <WhatsappLogo weight="regular" className="w-4 h-4" />
                Ask on WhatsApp
              </a>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(askInput);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              suppressHydrationWarning
              ref={askInputRef}
              type="text"
              value={askInput}
              onChange={(e) => setAskInput(e.target.value)}
              placeholder="Ask anything about check-in, airports, breakfast, pets..."
              className="flex-1 min-h-[44px] rounded-full border border-[#D1D5DB] bg-white px-4 text-sm text-[#1A1A1A]"
            />
            <button type="submit" className="btn-primary-yellow px-6 py-2.5 text-sm cursor-pointer">
              Ask
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {[
              'When is check-in?',
              'Is breakfast included?',
              'How close is the airport?',
              'Are pets allowed?',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleAsk(chip)}
                className="btn-secondary-outline px-3.5 py-2 text-xs sm:text-sm cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {askHistory.length > 0 && (
            <div className="space-y-2.5 pt-2">
              {askHistory.map((item, idx) => (
                <div key={idx} className="rounded-2xl bg-white border border-[#E5E7EB] p-4 text-sm space-y-1">
                  <p className="font-bold text-[#1A1A1A]">{item.q}</p>
                  <p className="text-[#374151]">{item.a}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5. ABOUT */}
        <section id="About" className="scroll-mt-36 pt-6 border-t border-[#E5E7EB] space-y-5">
          <h2 className="text-2xl font-bold text-[#1A1A1A]">About</h2>
          <p className="text-sm sm:text-base text-[#374151] leading-relaxed max-w-4xl">
            {property.longDescription}
          </p>
        </section>

        {/* 6. ROOMS ("Choose your room" with exact 5 room types and both rate plans) */}
        <section id="Rooms" className="scroll-mt-36 pt-8 border-t border-[#E5E7EB] space-y-5">
          <h2 className="text-2xl font-bold text-[#1A1A1A]">Choose your room</h2>

          {/* Date + Travelers controls */}
          <div className="relative rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="relative">
              <span className="block text-[11px] font-bold uppercase text-[#6B7280] mb-1">
                Start date — End date
              </span>
              <button
                type="button"
                onClick={() => {
                  setCalendarOpen((o) => !o);
                  setTravelersOpen(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D1D5DB] bg-white flex items-center gap-2 text-sm font-medium text-[#1A1A1A] cursor-pointer"
              >
                <Calendar weight="regular" className="w-4 h-4 text-[#6B7280]" />
                <span>
                  {datesReady
                    ? `${formatMonthDay(checkIn)} – ${formatMonthDay(safeCheckOut)}`
                    : 'Select stay dates'}
                </span>
              </button>
              {calendarOpen && (
                <div className="absolute left-0 mt-2 z-40 w-[min(92vw,620px)]">
                  <CalendarRangePicker
                    checkIn={checkIn}
                    checkOut={checkOut}
                    onChange={(ci, co) => {
                      setCheckIn(ci);
                      setCheckOut(co);
                    }}
                    onClose={() => setCalendarOpen(false)}
                  />
                </div>
              )}
            </div>

            <div className="relative">
              <span className="block text-[11px] font-bold uppercase text-[#6B7280] mb-1">
                Travelers
              </span>
              <button
                type="button"
                onClick={() => {
                  setTravelersOpen((o) => !o);
                  setCalendarOpen(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D1D5DB] bg-white flex items-center gap-2 text-sm font-medium text-[#1A1A1A] cursor-pointer"
              >
                <Users weight="regular" className="w-4 h-4 text-[#6B7280]" />
                <span>
                  {totalTravelers} {totalTravelers === 1 ? 'traveler' : 'travelers'},{' '}
                  {travelerRooms.length} {travelerRooms.length === 1 ? 'room' : 'rooms'}
                </span>
              </button>
              {travelersOpen && (
                <div className="absolute left-0 mt-2 z-40 w-[min(90vw,360px)]">
                  <TravelersPopover
                    rooms={travelerRooms}
                    onChange={setTravelerRooms}
                    onClose={() => setTravelersOpen(false)}
                  />
                </div>
              )}
            </div>

            <div className="text-xs text-[#6B7280] md:text-right pb-2">
              {sampleQuote.nights} {sampleQuote.nights === 1 ? 'night' : 'nights'} • GST{' '}
              {sampleQuote.gstPercent}% (CGST {sampleQuote.cgstPercent}% + SGST {sampleQuote.sgstPercent}%)
            </div>
          </div>

          {/* Transparent GST Notice */}
          <div className="rounded-[16px] bg-[#FFF8E1] border border-[#E6C79C] px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm">
            <TrendDown weight="regular" className="w-5 h-5 text-[#168A4A] shrink-0" />
            <span className="text-[#1A1A1A]">
              Direct farm stay tariff at <strong>{property.propertyName}</strong>. Choose either{' '}
              <strong>Breakfast included</strong> or <strong>Room only</strong> rate plan below.
            </span>
          </div>

          {/* Filter chips */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'All rate plans' },
                { key: 'breakfast', label: 'Breakfast included' },
                { key: 'room_only', label: 'Room only' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setPlanFilter(f.key as typeof planFilter)}
                  className={`min-h-[44px] px-4 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
                    planFilter === f.key
                      ? 'bg-[#FFC83D] border-[#FFC83D] text-[#1A1A1A]'
                      : 'bg-white border-[#D1D5DB] text-[#374151] hover:border-[#9CA3AF]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <span className="text-sm font-medium text-[#6B7280]">
              Showing {property.roomTypes.length} of {property.roomTypes.length} room types
            </span>
          </div>

          {/* Room Cards (ordered with selected roomType first) */}
          <div className="space-y-6">
            {[...property.roomTypes]
              .filter((r) => {
                const live = liveAvailMap[r.slug];
                return live ? live.showOnWebsite !== false : true;
              })
              .sort((a, b) => {
                if (!initialRoomType) return 0;
                const aMatch = a.id === initialRoomType || a.slug === initialRoomType;
                const bMatch = b.id === initialRoomType || b.slug === initialRoomType;
                if (aMatch && !bMatch) return -1;
                if (!aMatch && bMatch) return 1;
                return 0;
              })
              .map((room) => {
                const live = liveAvailMap[room.slug];
                const isSelectedRoom = Boolean(
                  initialRoomType && (room.id === initialRoomType || room.slug === initialRoomType)
                );
                const roomName = live?.name || room.name;
                const roomDescription = live?.description || room.description;
                const roomImages = live?.images?.length ? live.images : room.images;
                const roomMaxSleeps = live?.maxSleeps || room.sleeps;
                const roomBathrooms = live?.bathroomCount || room.bathroomCount || 1;
                const roomSizeLabel = live?.sizeLabel || room.sizeLabel;
                const roomAmenities = live?.amenities;

                const availableUnits = live ? live.availableUnits : room.inventory;
                const isBlocked = live ? live.isBlocked : false;
                const perRoomGuests = Math.ceil(totalTravelers / travelerRooms.length);
                const fitsGuests = roomMaxSleeps >= perRoomGuests;
                const hasUnits = availableUnits >= travelerRooms.length && !isBlocked;

                const mergedPlans = room.ratePlans
                  .map((rp) => {
                    const liveRp = live?.ratePlans.find((lr) => lr.code === rp.code);
                    return {
                      ...rp,
                      weekdayPrice: liveRp?.weekdayPriceInr ?? rp.weekdayPrice,
                      weekendPrice: liveRp?.weekendPriceInr ?? rp.weekendPrice,
                      originalPrice: liveRp?.originalPriceInr ?? rp.originalPrice,
                      cancellationText: liveRp?.cancellationPolicy ?? rp.cancellationText,
                    };
                  })
                  .filter((rp) => planFilter === 'all' || rp.code === planFilter);

                return (
                  <article
                    key={room.id}
                    id={`room-${room.id}`}
                    className={`scroll-mt-36 rounded-[16px] bg-white overflow-hidden transition-all duration-200 hover:shadow-md grid grid-cols-1 lg:grid-cols-12 ${
                      isSelectedRoom ? 'border-2 border-[#FFC83D] shadow-md' : 'border border-[#E6C79C]'
                    }`}
                  >
                    <div className="lg:col-span-4 p-3 flex flex-col justify-between bg-[#FAFAFA]">
                      <RoomPhotoSlider images={roomImages} roomName={roomName} />
                      <div className="mt-2.5 px-1 space-y-1">
                        <span className="inline-block rounded-full bg-white border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#374151]">
                          {room.roomTypeLabel} • {roomSizeLabel}
                        </span>
                        <p
                          className={`text-xs font-bold ${
                            isBlocked || availableUnits === 0
                              ? 'text-[#DC2626]'
                              : availableUnits === 1
                                ? 'text-[#D97706]'
                                : 'text-[#168A4A]'
                          }`}
                        >
                          {isBlocked
                            ? 'Unavailable (dates blocked)'
                            : availableUnits === 0
                              ? 'Sold out for selected dates'
                              : availableUnits === 1
                                ? 'Last room available for these dates'
                                : `${availableUnits} rooms available`}
                        </p>
                      </div>
                    </div>

                    <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xl font-bold text-[#1A1A1A]">{roomName}</h3>
                            {isSelectedRoom && (
                              <span className="rounded-full bg-[#FFC83D] text-[#1A1A1A] text-xs font-bold px-3 py-0.5">
                                Selected
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-[#6B7280]">{roomSizeLabel}</span>
                        </div>

                        <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-[#374151]">
                          <span className="inline-flex items-center gap-1.5">
                            <Bed weight="regular" className="w-4 h-4 text-[#6B7280]" />
                            1 bedroom/studio
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Bathtub weight="regular" className="w-4 h-4 text-[#6B7280]" />
                            {roomBathrooms} bathroom{roomBathrooms > 1 ? 's' : ''} with shower
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users weight="regular" className="w-4 h-4 text-[#6B7280]" />
                            Max {roomMaxSleeps} adults
                          </span>
                          {(!roomAmenities || roomAmenities.wifi) && (
                            <span className="inline-flex items-center gap-1.5">
                              <WifiHigh weight="regular" className="w-4 h-4 text-[#168A4A]" />
                              Wi-Fi (free)
                            </span>
                          )}
                          {(!roomAmenities || roomAmenities.ac) && (
                            <span className="inline-flex items-center gap-1.5">
                              <Snowflake weight="regular" className="w-4 h-4 text-[#6B7280]" />
                              Air conditioning
                            </span>
                          )}
                          {(!roomAmenities || roomAmenities.parking) && (
                            <span className="inline-flex items-center gap-1.5">
                              <ForkKnifePlaceholder />
                              Parking available
                            </span>
                          )}
                        </div>

                        <p className="mt-2.5 text-xs text-[#6B7280] leading-relaxed">{roomDescription}</p>
                      </div>

                      {/* Rate Plans */}
                      <div className="space-y-2.5 pt-2 border-t border-[#E5E7EB]">
                        {mergedPlans.map((plan) => {
                          const quote = calculateGstQuote({
                            nightlyRateInr: plan.weekdayPrice,
                            weekendRateInr: plan.weekendPrice,
                            checkInIso: checkIn,
                            checkOutIso: safeCheckOut,
                            roomsCount: travelerRooms.length,
                          });

                          return (
                            <div
                              key={plan.id}
                              className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <p className="text-sm font-bold text-[#1A1A1A]">{plan.name}</p>
                                <p className="text-xs text-[#6B7280] flex items-center gap-1.5">
                                  <Check weight="regular" className="w-3.5 h-3.5 text-[#168A4A]" />
                                  {plan.cancellationText}
                                </p>
                                <p className="text-[11px] text-[#6B7280]">
                                  Taxable {quote.formattedTaxable} + GST {quote.gstPercent}% ({quote.formattedGst})
                                </p>
                              </div>

                              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                                <div className="text-left sm:text-right">
                                  <p className="text-sm font-bold text-[#168A4A]">
                                    {formatInrPerNight(quote.effectiveNightlyInr)}
                                  </p>
                                  <div className="flex items-baseline sm:justify-end gap-1.5">
                                    <span className="text-lg font-bold text-[#1A1A1A]">
                                      {quote.formattedGrandTotal}
                                    </span>
                                    {showOriginalPrice && plan.originalPrice && (
                                      <span className="text-xs text-[#6B7280] line-through">
                                        {formatInr(plan.originalPrice * quote.nights)}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#6B7280]">Total with taxes &amp; round-off</p>
                                </div>

                                {!fitsGuests ? (
                                  <Button variant="secondary" disabled className="text-xs">
                                    Max {roomMaxSleeps} adults/room
                                  </Button>
                                ) : !hasUnits ? (
                                  <Button variant="secondary" disabled className="text-xs">
                                    Sold out
                                  </Button>
                                ) : (
                                  <Button variant="primary" onClick={() => handleReserve(room, plan)}>
                                    Reserve
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>

        {/* 7. POLICIES & FEES */}
        <section id="Policies" className="scroll-mt-36 pt-10 border-t border-[#E5E7EB] space-y-6">
          <h2 className="text-2xl font-bold text-[#1A1A1A]">Policies &amp; fees</h2>

          <div className="rounded-[16px] border border-[#E6C79C] bg-[#FFF8E1] p-4 text-xs sm:text-sm text-[#1A1A1A]">
            <strong>Announcement:</strong> {PROPERTY_POLICIES.taxAnnouncement}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#374151]">
            <div className="rounded-[16px] border border-[#E5E7EB] p-5 space-y-3">
              <h3 className="font-bold text-[#1A1A1A] flex items-center gap-2">
                <Clock weight="regular" className="w-4 h-4 text-[#6B7280]" />
                Check-in &amp; Check-out
              </h3>
              <p>
                <strong>Check-in:</strong> {PROPERTY_POLICIES.checkIn}
              </p>
              <p>
                <strong>Check-out:</strong> {PROPERTY_POLICIES.checkOut}
              </p>
              <p className="text-xs text-[#6B7280]">{PROPERTY_POLICIES.groupBookingPolicy}</p>
              <div className="pt-1">
                <h4 className="font-bold text-[#1A1A1A]">Special check-in instructions</h4>
                <p className="text-xs text-[#374151] mt-1">{PROPERTY_POLICIES.specialCheckInInstructions}</p>
              </div>
            </div>

            <div className="rounded-[16px] border border-[#E5E7EB] p-5 space-y-3">
              <h3 className="font-bold text-[#1A1A1A] flex items-center gap-2">
                <PawPrint weight="regular" className="w-4 h-4 text-[#6B7280]" />
                Pets
              </h3>
              <p>{PROPERTY_POLICIES.pets}</p>

              <h3 className="font-bold text-[#1A1A1A] flex items-center gap-2 pt-2">
                <Baby weight="regular" className="w-4 h-4 text-[#6B7280]" />
                Extra beds
              </h3>
              <p>{PROPERTY_POLICIES.childrenAndExtraBeds}</p>
            </div>

            <div className="rounded-[16px] border border-[#E5E7EB] p-5 space-y-3">
              <h3 className="font-bold text-[#1A1A1A] flex items-center gap-2">
                <CreditCard weight="regular" className="w-4 h-4 text-[#6B7280]" />
                Payment &amp; GST rules
              </h3>
              <ul className="list-disc list-inside text-xs sm:text-sm space-y-1">
                {PROPERTY_POLICIES.paymentTypes.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="text-xs text-[#6B7280]">
                Bookings phone: {property.bookingsPhone} • Other contact: {property.otherPhone}
              </p>
            </div>

            <div className="rounded-[16px] border border-[#E5E7EB] p-5 space-y-3">
              <h3 className="font-bold text-[#1A1A1A]">You need to know</h3>
              <ul className="list-disc list-inside text-xs sm:text-sm space-y-1">
                {PROPERTY_POLICIES.youNeedToKnow.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>

              <h3 className="font-bold text-[#1A1A1A] flex items-center gap-2 pt-2">
                <ShieldCheck weight="regular" className="w-4 h-4 text-[#168A4A]" />
                Safety &amp; desk support
              </h3>
              <ul className="space-y-1 text-xs sm:text-sm">
                {PROPERTY_POLICIES.safetyFeatures.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <Check weight="regular" className="w-4 h-4 text-[#168A4A] shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 8. ACCESSIBILITY */}
        <section id="Accessibility" className="scroll-mt-36 pt-10 border-t border-[#E5E7EB] space-y-4">
          <h2 className="text-2xl font-bold text-[#1A1A1A] flex items-center gap-2">
            <Wheelchair weight="regular" className="w-6 h-6 text-[#1A1A1A]" />
            <span>Accessibility</span>
          </h2>
          <p className="text-sm text-[#374151]">{PROPERTY_ACCESSIBILITY.intro}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[16px] border border-[#E5E7EB] p-5 space-y-2.5">
              <h3 className="font-bold text-[#1A1A1A]">Property &amp; Common areas</h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                {PROPERTY_ACCESSIBILITY.commonAreas.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle weight="regular" className="w-4 h-4 text-[#168A4A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[16px] border border-[#E5E7EB] p-5 space-y-2.5">
              <h3 className="font-bold text-[#1A1A1A]">Rooms</h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                {PROPERTY_ACCESSIBILITY.rooms.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle weight="regular" className="w-4 h-4 text-[#168A4A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 9. GUEST REVIEWS */}
        <ReviewsSection property={property} />
      </div>

      {/* Mobile Sticky Bottom Action Bar (respects safe-area padding) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#168A4A]">
            {formatInrPerNight(property.roomTypes[0].ratePlans[0].weekdayPrice)}
          </p>
          <p className="text-[11px] text-[#6B7280]">
            {formatMonthDay(checkIn)} – {formatMonthDay(safeCheckOut)}
          </p>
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
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp property"
            className="w-11 h-11 rounded-full border border-[#D1D5DB] bg-white inline-flex items-center justify-center text-[#168A4A]"
          >
            <WhatsappLogo weight="regular" className="w-5 h-5" />
          </a>
          <button
            type="button"
            onClick={() => scrollTo('Rooms')}
            className="btn-primary-yellow px-5 py-2.5 text-sm cursor-pointer"
          >
            Reserve
          </button>
        </div>
      </div>

      {/* Share / Save Toast feedback */}
      {(shareToast || saveToast) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[80] rounded-full bg-[#1A1A1A] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-3 whitespace-nowrap"
        >
          <span>
            {shareToast
              ? 'Link copied'
              : saveToast === 'saved'
              ? 'Saved to your list'
              : 'Removed from saved list'}
          </span>
          {saveToast === 'saved' && (
            <Link href="/saved" className="text-[#FFC83D] underline underline-offset-2 font-bold">
              View saved
            </Link>
          )}
        </div>
      )}

      <BentoGalleryModal
        open={galleryOpen}
        images={allGalleryUrls}
        initialIndex={galleryIndex}
        onClose={() => setGalleryOpen(false)}
        propertyName={property.propertyName}
      />

      <DetailsFeesModal
        open={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        property={property}
        onAskPreset={(preset) => {
          scrollTo('Ask');
          if (preset) handleAsk(preset);
          else askInputRef.current?.focus();
        }}
      />
    </div>
  );
}

function ForkKnifePlaceholder() {
  return <MapPin weight="regular" className="w-4 h-4 text-[#6B7280]" />;
}
