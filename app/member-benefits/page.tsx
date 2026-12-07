import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle, Tag } from '@phosphor-icons/react/ssr';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Member Benefits',
  description: `Manage direct reservations, UPI payment verification, and GST invoices on ${SITE_CONFIG.hotelName}.`,
};

export default function MemberBenefitsPage() {
  const perks = [
    `Direct booking access for all 5 room types at ${SITE_CONFIG.propertyName}, Mankulam, Munnar`,
    'Instant UPI QR payment & UTR tracking in your personal dashboard',
    'Downloadable GST Tax Invoices & Payment Receipts upon confirmation',
    'Direct phone (9498497100) and WhatsApp arrival coordination',
    'Profile management with saved GSTIN & quick prefill at checkout',
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="rounded-3xl bg-[#FFFBF2] border border-[#E6C79C] p-7 sm:p-10 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FFC83D] flex items-center justify-center">
          <Tag weight="regular" className="w-6 h-6 text-[#1A1A1A]" />
        </div>
        <h1 className="text-3xl font-bold text-[#1A1A1A]">
          {SITE_CONFIG.brandName} Member Benefits
        </h1>
        <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
          Creating an account is free and gives you direct reservations, UPI payment submission, and downloadable GST invoices.
        </p>

        <ul className="space-y-3 pt-2">
          {perks.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-sm text-[#1A1A1A]">
              <CheckCircle weight="regular" className="w-5 h-5 text-[#168A4A] shrink-0 mt-0.5" />
              <span>{p}</span>
            </li>
          ))}
        </ul>

        <div className="pt-4 flex flex-wrap gap-3">
          <Link href="/signin" className="btn-primary-yellow px-6 py-3 text-sm inline-flex items-center">
            Sign in or create free account
          </Link>
          <Link href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`} className="btn-secondary-outline px-6 py-3 text-sm inline-flex items-center">
            View rooms
          </Link>
        </div>
      </div>
    </div>
  );
}
