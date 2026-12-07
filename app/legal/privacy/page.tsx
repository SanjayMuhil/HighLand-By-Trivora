import React from 'react';
import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Privacy Statement',
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Privacy Statement</h1>
      <p>
        {SITE_CONFIG.hotelName} collects only the information necessary to process your stay reservations, issue Indian GST tax receipts, and provide guest support.
      </p>
      <h2 className="text-xl font-bold text-[#1A1A1A]">Data Security</h2>
      <p>
        Account passwords are salted and hashed with bcrypt, and authentication sessions use HTTP-only cookies. Payment card and UPI credentials are processed directly by Razorpay and are never stored on our servers.
      </p>
      <h2 id="choices" className="scroll-mt-24 text-xl font-bold text-[#1A1A1A]">
        Your Privacy Choices
      </h2>
      <p>
        You may update your profile details or request account deletion anytime by contacting {SITE_CONFIG.email}.
      </p>
    </div>
  );
}
