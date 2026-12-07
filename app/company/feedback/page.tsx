'use client';

import React, { useState } from 'react';
import { CheckCircle } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';

export default function FeedbackPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Share feedback</h1>
      <p className="text-sm sm:text-base text-[#374151]">
        Tell us how we can improve your stay at {SITE_CONFIG.propertyName} ({SITE_CONFIG.brandName}).
      </p>

      {sent ? (
        <div className="rounded-[20px] border border-[#BBF7D0] bg-[#DCFCE7] p-6 text-center space-y-2">
          <CheckCircle weight="regular" className="w-8 h-8 text-[#168A4A] mx-auto" />
          <p className="font-bold text-[#1A1A1A]">Thank you for your feedback!</p>
          <p className="text-sm text-[#166534]">Our team reviews every guest note.</p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="rounded-[20px] border border-[#E5E7EB] p-6 space-y-4 bg-white"
        >
          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Name
            <input
              suppressHydrationWarning
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Email
            <input
              suppressHydrationWarning
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Your feedback
            <textarea
              suppressHydrationWarning
              required
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-sm"
            />
          </label>
          <button type="submit" className="btn-primary-yellow px-6 py-2.5 text-sm cursor-pointer">
            Send feedback
          </button>
        </form>
      )}
    </div>
  );
}
