import React from 'react';
import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Content Guidelines',
};

export default function ContentGuidelinesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Content Guidelines & Reporting</h1>
      <p>
        Reviews, property descriptions, and photos published on {SITE_CONFIG.hotelName} must reflect genuine guest stays and accurate on-site facilities.
      </p>
      <p>
        Promotional spam, personal contact numbers in review comments, or abusive language are removed. To report inaccurate listing details, email{' '}
        <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-[#1A1A1A]">
          {SITE_CONFIG.email}
        </a>.
      </p>
    </div>
  );
}
