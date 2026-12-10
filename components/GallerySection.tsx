'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { CaretLeft, CaretRight, X } from '@phosphor-icons/react';
import { ALL_FOLDER_IMAGES, PROPERTY_GALLERY_IMAGES } from '@/src/data/images';

export function GallerySection() {
  const stripRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const photoMap = new Map(PROPERTY_GALLERY_IMAGES.map((photo) => [photo.url, photo]));
  const photos = ALL_FOLDER_IMAGES.map((src, i) => {
    const known = photoMap.get(src);
    return {
      src,
      alt: known?.alt ?? `HIGH GUESTHOUSE Munnar stay photo ${i + 1}`,
      caption: known?.category,
    };
  });

  const updatePosition = () => {
    const el = stripRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
    const cards = Array.from(el.children) as HTMLElement[];
    const nearest = cards.reduce((best, card, i) => {
      const distance = Math.abs(card.offsetLeft - el.scrollLeft);
      return distance < best.distance ? { index: i, distance } : best;
    }, { index: 0, distance: Number.POSITIVE_INFINITY });
    setIndex(nearest.index);
  };

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    updatePosition();
    el.addEventListener('scroll', updatePosition, { passive: true });
    return () => el.removeEventListener('scroll', updatePosition);
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const previous = document.activeElement as HTMLElement | null;
    modalRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxIndex(null);
      if (event.key === 'ArrowLeft') setLightboxIndex((i) => i === null ? null : (i - 1 + photos.length) % photos.length);
      if (event.key === 'ArrowRight') setLightboxIndex((i) => i === null ? null : (i + 1) % photos.length);
      if (event.key === 'Tab') {
        const focusable = modalRef.current?.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [lightboxIndex, photos.length]);

  const scroll = (direction: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: reduce ? 'instant' : 'smooth' });
  };

  const touchStartRef = useRef(0);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45 }}
      aria-label="Gallery"
      className="bg-[#FAFAFA] py-12 md:py-[72px] border-b border-[#E5E7EB]"
    >
      <div className="max-w-[1200px] mx-auto px-4 md:px-6">
        <div className="text-center mb-8">
          <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">Gallery</h2>
          <p className="mt-2 text-base text-[#6B7280]">A look around HIGH GUESTHOUSE.</p>
        </div>

        <div className="relative">
          <button type="button" aria-label="Previous gallery photos" disabled={atStart} onClick={() => scroll(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md disabled:opacity-40 inline-flex items-center justify-center">
            <CaretLeft weight="regular" className="w-5 h-5" />
          </button>
          <div
            ref={stripRef}
            onWheel={(event) => {
              if (Math.abs(event.deltaX) > 0 || event.shiftKey) {
                stripRef.current?.scrollBy({ left: event.deltaX || event.deltaY });
              }
            }}
            className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar px-14"
          >
            {photos.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => setLightboxIndex(i)}
                aria-label={`Open ${photo.alt}`}
                className="relative h-[220px] md:h-[280px] min-w-[240px] w-[240px] md:w-[320px] shrink-0 snap-start overflow-hidden rounded-[16px] bg-[#F3F4F6] cursor-pointer"
              >
                <Image src={photo.src} alt={photo.alt} fill loading="lazy" sizes="(max-width: 768px) 240px, 320px" className="object-cover" />
              </button>
            ))}
          </div>
          <button type="button" aria-label="Next gallery photos" disabled={atEnd} onClick={() => scroll(1)} className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md disabled:opacity-40 inline-flex items-center justify-center">
            <CaretRight weight="regular" className="w-5 h-5" />
          </button>
        </div>
        <p className="mt-4 text-center text-sm font-medium text-[#374151]">{index + 1} / {photos.length}</p>
      </div>

      {lightboxIndex !== null && (
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          onTouchStart={(event) => { touchStartRef.current = event.touches[0].clientX; }}
          onTouchEnd={(event) => {
            const delta = event.changedTouches[0].clientX - touchStartRef.current;
            if (Math.abs(delta) > 50) setLightboxIndex((i) => i === null ? null : (i + (delta < 0 ? 1 : -1) + photos.length) % photos.length);
          }}
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
        >
          <button type="button" aria-label="Close gallery" onClick={() => setLightboxIndex(null)} className="absolute right-4 top-4 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center">
            <X weight="regular" className="w-5 h-5" />
          </button>
          <button type="button" aria-label="Previous photo" onClick={() => setLightboxIndex((i) => i === null ? null : (i - 1 + photos.length) % photos.length)} className="absolute left-3 md:left-6 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center">
            <CaretLeft weight="regular" className="w-5 h-5" />
          </button>
          <div className="relative w-full max-w-[1200px] h-[70svh]">
            <Image src={photos[lightboxIndex].src} alt={photos[lightboxIndex].alt} fill sizes="100vw" className="object-contain" />
            {photos[lightboxIndex].caption && (
              <p className="absolute bottom-[-40px] inset-x-0 text-center text-sm text-white">{photos[lightboxIndex].caption}</p>
            )}
          </div>
          <button type="button" aria-label="Next photo" onClick={() => setLightboxIndex((i) => i === null ? null : (i + 1) % photos.length)} className="absolute right-3 md:right-6 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center">
            <CaretRight weight="regular" className="w-5 h-5" />
          </button>
          <p className="absolute bottom-4 text-white text-sm">{lightboxIndex + 1} / {photos.length}</p>
        </div>
      )}
    </motion.section>
  );
}
