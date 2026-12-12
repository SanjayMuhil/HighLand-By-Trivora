import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/config';
import { ContactVisitingCardClient } from '@/components/ContactVisitingCardClient';

export const metadata: Metadata = {
  title: 'Contact us',
  description: `Contact ${SITE_CONFIG.propertyName} (${SITE_CONFIG.address}) by phone, WhatsApp, or email.`,
};

export default function ContactPage() {
  return <ContactVisitingCardClient />;
}
