import React from 'react';
import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Terms of Service</h1>
      <p>
        Welcome to {SITE_CONFIG.hotelName}. By browsing or reserving a stay on our platform, you agree to these terms governing bookings, cancellations, Indian GST invoicing, and guest conduct.
      </p>
      <h2 className="text-xl font-bold text-[#1A1A1A]">1. Reservations & 10-Minute Holds</h2>
      <p>
        Online Razorpay reservations place a temporary 10-minute hold on your chosen room. A booking is confirmed only once payment settlement is verified via our Razorpay webhook or when you confirm a Pay at Hotel reservation.
      </p>
      <h2 className="text-xl font-bold text-[#1A1A1A]">2. Check-in ID Requirements</h2>
      <p>
        All adult guests must carry an original Government-issued photo ID (Aadhaar, Passport, Driving Licence, or Voter ID) at check-in in Kerala.
      </p>
      <h2 id="content-guidelines" className="scroll-mt-24 text-xl font-bold text-[#1A1A1A]">
        3. Content Guidelines & Reporting
      </h2>
      <p>
        Reviews may only be submitted by guests with completed stays. Abusive, fraudulent, or promotional content may be moderated or removed by our operations team.
      </p>
    </div>
  );
}
