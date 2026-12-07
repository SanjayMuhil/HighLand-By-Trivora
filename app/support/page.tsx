import React from 'react';
import type { Metadata } from 'next';
import { SupportClient } from '@/components/SupportClient';

export const metadata: Metadata = {
  title: 'Help Center & Support',
  description: 'Search help articles on bookings, cancellations, refunds, Indian GST, and Munnar stays.',
};

export default function SupportPage() {
  return <SupportClient />;
}
