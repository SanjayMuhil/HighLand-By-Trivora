'use client';

import React, { useEffect, useState } from 'react';
import {
  ChatCircle,
  CheckCircle,
  Eye,
  EyeSlash,
  PencilSimple,
  Star,
  Trash,
  X,
} from '@phosphor-icons/react';
import { api, DemoReviewRecord } from '@/src/lib/api';
import { SafeImage } from './SafeImage';
import { Button } from './Button';

function ReviewThumbnail({ src, alt }: { src: string; alt: string }) {
  const [resolved, setResolved] = useState<string | null>(src.startsWith('/') ? src : null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!src.startsWith('media:')) return;
    let active = true;
    api.payments.getProofUrl(src).then((url) => {
      if (active && url) setResolved(url);
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolved) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setZoomed(true)}
        className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E5E7EB] shrink-0 cursor-pointer hover:opacity-90"
        aria-label="Enlarge review photo"
      >
        <SafeImage
          src={resolved}
          alt={alt}
          fallbackTitle="Stay photo"
          fill
          loading="lazy"
          sizes="64px"
          className="object-cover"
        />
      </button>

      {zoomed && (
        <div
          className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Close photo"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <X weight="regular" className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolved}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] rounded-xl object-contain"
          />
        </div>
      )}
    </>
  );
}

export function ReviewCard({
  review,
  canEdit = false,
  canDelete = false,
  isAdmin = false,
  onEdit,
  onDelete,
  onToggleHidden,
  className = '',
}: {
  review: DemoReviewRecord;
  canEdit?: boolean;
  canDelete?: boolean;
  isAdmin?: boolean;
  onEdit?: (review: DemoReviewRecord) => void;
  onDelete?: (review: DemoReviewRecord) => void;
  onToggleHidden?: (review: DemoReviewRecord) => void;
  className?: string;
}) {
  const initials = review.authorName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <article
      className={`rounded-[16px] border border-[#E5E7EB] bg-white p-5 space-y-3 flex flex-col justify-between transition-all duration-200 hover:shadow-[0_10px_28px_rgba(26,26,26,0.06)] ${
        review.hidden ? 'opacity-65 bg-[#FAFAFA]' : ''
      } ${className}`}
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FFF8E1] border border-[#E6C79C] text-[#1A1A1A] font-bold text-xs flex items-center justify-center shrink-0">
              {initials || 'G'}
            </div>
            <div>
              <p className="text-sm font-bold text-[#1A1A1A] leading-tight">{review.authorName}</p>
              <p className="text-[11px] text-[#6B7280]">
                {review.travelerType} • {review.stayLabel}
                {review.roomName ? ` • ${review.roomName}` : ''}
              </p>
            </div>
          </div>

          <span className="rounded-lg bg-[#168A4A] text-white text-xs font-bold px-2 py-1 shrink-0">
            {review.overallScore.toFixed(1)}/10
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-0.5" aria-label={`${review.starRating} out of 5 stars`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                weight={i < review.starRating ? 'fill' : 'regular'}
                className={`w-4 h-4 ${i < review.starRating ? 'text-[#FFC83D]' : 'text-[#D1D5DB]'}`}
              />
            ))}
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              review.isVerifiedStay
                ? 'bg-[#DCFCE7] text-[#166534]'
                : 'bg-[#F3F4F6] text-[#374151]'
            }`}
          >
            {review.isVerifiedStay && <CheckCircle weight="regular" className="w-3.5 h-3.5" />}
            {review.verifiedLabel}
          </span>
          {review.hidden && (
            <span className="rounded-full bg-[#FEE2E2] text-[#991B1B] px-2.5 py-0.5 text-[11px] font-bold">
              Hidden
            </span>
          )}
        </div>

        {review.title && (
          <h4 className="text-sm font-bold text-[#1A1A1A] leading-snug">{review.title}</h4>
        )}

        <p className="text-sm text-[#374151] leading-relaxed">{review.comment}</p>

        {review.photos && review.photos.length > 0 && (
          <div className="flex items-center gap-2 pt-1 overflow-x-auto no-scrollbar">
            {review.photos.slice(0, 3).map((img, i) => (
              <ReviewThumbnail
                key={`${review.id}-p-${i}`}
                src={img}
                alt={`Guest photo from ${review.authorName} at HIGHLAND`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        {review.managerReply && (
          <div className="rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] p-3 text-xs space-y-1">
            <p className="font-bold text-[#1A1A1A] inline-flex items-center gap-1.5">
              <ChatCircle weight="regular" className="w-3.5 h-3.5 text-[#168A4A]" />
              {review.managerReply.author}
            </p>
            <p className="text-[#374151]">{review.managerReply.text}</p>
          </div>
        )}

        {(canEdit || canDelete || isAdmin) && (
          <div className="pt-2 border-t border-[#F3F4F6] flex flex-wrap items-center gap-2">
            {canEdit && onEdit && (
              <Button size="sm" variant="secondary" onClick={() => onEdit(review)}>
                <PencilSimple weight="regular" className="w-3.5 h-3.5" />
                Edit
              </Button>
            )}
            {isAdmin && onToggleHidden && (
              <Button size="sm" variant="secondary" onClick={() => onToggleHidden(review)}>
                {review.hidden ? (
                  <>
                    <Eye weight="regular" className="w-3.5 h-3.5" />
                    Unhide
                  </>
                ) : (
                  <>
                    <EyeSlash weight="regular" className="w-3.5 h-3.5" />
                    Hide
                  </>
                )}
              </Button>
            )}
            {(canDelete || isAdmin) && onDelete && (
              <Button size="sm" variant="secondary" onClick={() => onDelete(review)}>
                <Trash weight="regular" className="w-3.5 h-3.5 text-[#DC2626]" />
                Delete
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
