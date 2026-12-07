import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: `About ${SITE_CONFIG.hotelName}`,
  description: `Learn about ${SITE_CONFIG.propertyName} in ${SITE_CONFIG.locationLabel} operated by ${SITE_CONFIG.brandName}.`,
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-12 space-y-10">
      <section className="space-y-4">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1A1A1A]">About {SITE_CONFIG.hotelName}</h1>
        <p className="text-base text-[#374151] leading-relaxed">
          {SITE_CONFIG.brandName} operates direct reservations for <strong>{SITE_CONFIG.propertyName}</strong> at {SITE_CONFIG.address}. Guests book directly with clear Indian GST invoices, UPI verification, and 24-hour front desk coordination.
        </p>
      </section>

      <section id="careers" className="scroll-mt-24 rounded-[20px] border border-[#E5E7EB] p-6 sm:p-8 space-y-3">
        <h2 className="text-2xl font-bold text-[#1A1A1A]">Careers &amp; Enquiries</h2>
        <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
          Write to{' '}
          <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-[#1A1A1A]">
            {SITE_CONFIG.email}
          </a>{' '}
          or call bookings at <a href={SITE_CONFIG.phoneHref} className="underline">{SITE_CONFIG.bookingsPhone}</a>.
        </p>
        <div className="pt-2">
          <Link
            href={`/properties/${SITE_CONFIG.propertySlug}`}
            className="btn-primary-yellow px-6 py-2.5 text-sm inline-flex items-center"
          >
            Explore {SITE_CONFIG.propertyName}
          </Link>
        </div>
      </section>
    </div>
  );
}
