import React from 'react';
import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Rewards Terms',
};

export default function RewardsTermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Member Rewards Terms</h1>
      <p>
        Signed-in members of {SITE_CONFIG.hotelName} receive access to Member Prices, seasonal weekend deals (minimum 20% off eligible Friday–Sunday dates), and priority early check-in subject to availability.
      </p>
      <p>
        Promotional discounts apply to room tariffs before Indian GST; GST is calculated on the discounted room tariff per applicable slabs.
      </p>
    </div>
  );
}
