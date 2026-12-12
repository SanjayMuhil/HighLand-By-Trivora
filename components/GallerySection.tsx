'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ArrowsIn,
  ArrowsOut,
  CaretLeft,
  CaretRight,
  X,
} from '@phosphor-icons/react';
import { ALL_FOLDER_IMAGES, PROPERTY_GALLERY_IMAGES } from '@/src/data/images';
import { usePrefersReducedMotion } from '@/src/utils/usePrefersReducedMotion';

export function GallerySection() {
  const stripRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const [index, setIndex] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const photoMap = new Map(PROPERTY_GALLERY_IMAGES.map((photo) => [photo.url, photo]));
  const photos = ALL_FOLDER_IMAGES.map((src, i) => {
    const known = photoMap.get(src);
    return {
      src,
      alt: known?.alt ?? `HIGHLAND Munnar stay photo ${i + 1}`,
      caption: known?.category,
    };
  });

  const updatePosition = () => {
    const el = stripRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
    setScrollPct(Math.min(100, Math.round((el.scrollLeft / maxScroll) * 100)));

    const step = el.scrollWidth / Math.max(1, photos.length);
    setIndex(Math.min(photos.length - 1, Math.max(0, Math.round(el.scrollLeft / Math.max(1, step)))));
  };

  const scroll = (dir: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.round(el.clientWidth * 0.8),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const toggleFullscreen = async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement && modalRef.current?.requestFullscreen) {
        await modalRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback: modal already covers 100vw x 100dvh
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prev = document.activeElement as HTMLElement | null;
    modalRef.current?.querySelector<HTMLElement>('button')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setZoom(1);
        setLightboxIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
      } else if (e.key === 'ArrowRight') {
        setZoom(1);
        setLightboxIndex((i) => (i === null ? null : (i + 1) % photos.length));
      } else if (e.key === 'Tab' && modalRef.current) {
        const items = modalRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [lightboxIndex, photos.length]);

  const touchStartX = useRef<number | null>(null);
  const pinchStartDist = useRef<number | null>(null);

  const getPinchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return null;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45 }}
      aria-label="Gallery"
      className="bg-[#FAFAFA] py-12 md:py-[72px] border-b border-[#E5E7EB]"
    >
      <div className="max-w-[1200px] mx-auto px-4 md:px-6">
        <div className="text-center mb-8">
          <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">Gallery</h2>
          <p className="mt-2 text-base text-[#6B7280]">A look around HIGHLAND.</p>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="Previous gallery photos"
            disabled={atStart}
            onClick={() => scroll(-1)}
            className="hidden md:inline-flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md disabled:opacity-35 items-center justify-center cursor-pointer"
          >
            <CaretLeft weight="regular" className="w-5 h-5" />
          </button>

          <div
            ref={stripRef}
            onScroll={updatePosition}
            onWheel={(e) => {
              if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                e.currentTarget.scrollLeft += e.deltaY || e.deltaX;
              }
            }}
            className="flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar py-1 px-4 md:px-0"
          >
            {photos.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => {
                  setZoom(1);
                  setLightboxIndex(i);
                }}
                aria-label={`View ${photo.alt}`}
                className="relative shrink-0 snap-center md:snap-start rounded-[20px] overflow-hidden bg-[#E5E7EB] w-[calc(100%-32px)] h-[280px] md:w-[min(560px,46vw)] md:h-[380px] group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC83D]"
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 767px) 92vw, 560px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Next gallery photos"
            disabled={atEnd}
            onClick={() => scroll(1)}
            className="hidden md:inline-flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md disabled:opacity-35 items-center justify-center cursor-pointer"
          >
            <CaretRight weight="regular" className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile arrows + Progress bar & counter */}
        <div className="mt-5 flex flex-col items-center gap-2.5">
          <div className="w-48 h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden">
            <div
              className="h-full bg-[#FFC83D] rounded-full transition-all duration-200"
              style={{ width: `${Math.max(6, scrollPct)}%` }}
            />
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Previous photo strip"
              disabled={atStart}
              onClick={() => scroll(-1)}
              className="md:hidden w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-sm disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
            >
              <CaretLeft weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
            </button>
            <p className="text-center text-xs font-semibold text-[#6B7280]">
              {index + 1} / {photos.length}
            </p>
            <button
              type="button"
              aria-label="Next photo strip"
              disabled={atEnd}
              onClick={() => scroll(1)}
              className="md:hidden w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-sm disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
            >
              <CaretRight weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
            </button>
          </div>
        </div>
      </div>

      {/* True Full-Screen Lightbox */}
      {lightboxIndex !== null && (
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-label="Photo lightbox"
          className="fixed inset-0 z-[90] bg-black/95 flex flex-col items-center justify-center p-4"
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              pinchStartDist.current = getPinchDistance(e.touches);
              touchStartX.current = null;
            } else {
              touchStartX.current = e.touches[0].clientX;
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchStartDist.current) {
              const dist = getPinchDistance(e.touches);
              if (dist) {
                const nextZoom = Math.min(3, Math.max(1, Number((dist / pinchStartDist.current).toFixed(2))));
                setZoom(nextZoom);
              }
            }
          }}
          onTouchEnd={(e) => {
            pinchStartDist.current = null;
            if (touchStartX.current === null || zoom > 1.05) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            if (dx > 40) {
              setZoom(1);
              setLightboxIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
            } else if (dx < -40) {
              setZoom(1);
              setLightboxIndex((i) => (i === null ? null : (i + 1) % photos.length));
            }
            touchStartX.current = null;
          }}
        >
          <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
            >
              {isFullscreen ? (
                <ArrowsIn weight="regular" className="w-5 h-5" />
              ) : (
                <ArrowsOut weight="regular" className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (document.fullscreenElement) {
                  document.exitFullscreen().catch(() => {});
                }
                setLightboxIndex(null);
              }}
              aria-label="Close lightbox"
              className="w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
            >
              <X weight="regular" className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length);
            }}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center shadow z-20 cursor-pointer"
          >
            <CaretLeft weight="regular" className="w-5 h-5" />
          </button>

          <div
            className="relative w-full max-w-6xl h-[78vh] overflow-hidden flex items-center justify-center"
            onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2.2))}
          >
            <Image
              src={photos[lightboxIndex].src}
              alt={photos[lightboxIndex].alt}
              fill
              sizes="100vw"
              className="object-contain transition-transform duration-200 select-none"
              style={{ transform: `scale(${zoom})` }}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setLightboxIndex((lightboxIndex + 1) % photos.length);
            }}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center shadow z-20 cursor-pointer"
          >
            <CaretRight weight="regular" className="w-5 h-5" />
          </button>

          <div className="mt-3 text-center text-white text-xs sm:text-sm space-y-1">
            {photos[lightboxIndex].caption && <p className="font-semibold">{photos[lightboxIndex].caption}</p>}
            <p className="text-white/75">
              {lightboxIndex + 1} / {photos.length} • Double-tap or pinch to zoom
            </p>
          </div>
        </div>
      )}
    </motion.section>
  );
}
