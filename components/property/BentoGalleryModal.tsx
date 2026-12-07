'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CaretLeft, CaretRight, X } from '@phosphor-icons/react';
import { SafeImage } from '../SafeImage';

export function BentoGalleryModal({
  open,
  images,
  initialIndex = 0,
  onClose,
  propertyName,
}: {
  open: boolean;
  images: string[];
  initialIndex?: number;
  onClose: () => void;
  propertyName: string;
}) {
  if (!open || images.length === 0) return null;
  return (
    <GalleryContent
      key={`${initialIndex}-${open}`}
      images={images}
      initialIndex={initialIndex}
      onClose={onClose}
      propertyName={propertyName}
    />
  );
}

function GalleryContent({
  images,
  initialIndex,
  onClose,
  propertyName,
}: {
  images: string[];
  initialIndex: number;
  onClose: () => void;
  propertyName: string;
}) {
  const [index, setIndex] = useState(initialIndex);
  const touchStartX = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [images.length, onClose]);

  const currentUrl = images[index] ?? images[0];

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${propertyName} photo gallery`}
        className="fixed inset-0 z-[80] bg-black/92 flex flex-col justify-between p-4 sm:p-6"
      >
        <div className="flex items-center justify-between text-white">
          <span className="text-sm font-medium">
            {index + 1} / {images.length} — {propertyName}
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close photo gallery"
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center text-white cursor-pointer"
          >
            <X weight="regular" className="w-5 h-5" />
          </button>
        </div>

        <motion.div
          key={currentUrl}
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 1 }}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            if (delta < -40) setIndex((i) => (i + 1) % images.length);
            if (delta > 40) setIndex((i) => (i - 1 + images.length) % images.length);
            touchStartX.current = null;
          }}
          className="relative flex-1 my-4 max-w-5xl w-full mx-auto flex items-center justify-center"
        >
          <SafeImage
            src={currentUrl}
            alt={`${propertyName} photo ${index + 1}, Munnar`}
            fallbackTitle={propertyName}
            fill
            sizes="100vw"
            className="object-contain"
          />

          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
            aria-label="Previous photo"
            className="absolute left-2 sm:left-4 w-11 h-11 rounded-full bg-white/90 text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <CaretLeft weight="regular" className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % images.length)}
            aria-label="Next photo"
            className="absolute right-2 sm:right-4 w-11 h-11 rounded-full bg-white/90 text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <CaretRight weight="regular" className="w-5 h-5" />
          </button>
        </motion.div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 justify-center">
          {images.slice(0, 12).map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Select photo ${i + 1}`}
              className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer ${
                index === i ? 'border-[#FFC83D]' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <SafeImage src={img} alt={`Thumbnail ${i + 1}`} fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      </div>
    </AnimatePresence>
  );
}
