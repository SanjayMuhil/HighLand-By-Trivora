import React from 'react';
import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Accessibility Statement',
};

export default function AccessibilityPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Accessibility Statement</h1>
      <p>
        {SITE_CONFIG.hotelName} is committed to WCAG 2.1 AA accessibility across desktop and mobile devices, including full keyboard navigation, focus trapping in dialogs, semantic landmarks, and high-contrast typography.
      </p>
      <p>
        For property-specific mobility or sensory accommodations in {SITE_CONFIG.city}, please call {SITE_CONFIG.phone}.
      </p>
    </div>
  );
}
