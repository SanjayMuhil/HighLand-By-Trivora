import type { Metadata } from 'next';
import { Envelope, MapPin, Phone, WhatsappLogo } from '@phosphor-icons/react/ssr';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Contact us',
  description: `Contact ${SITE_CONFIG.propertyName} for bookings and guest enquiries.`,
};

export default function ContactPage() {
  return (
    <div className="max-w-[800px] mx-auto px-4 md:px-6 py-12 md:py-16 space-y-6">
      <header>
        <h1 className="text-3xl md:text-[38px] font-bold text-[#1A1A1A]">Contact us</h1>
        <p className="mt-3 text-base text-[#374151]">We are here to help with your stay at {SITE_CONFIG.propertyName}.</p>
      </header>
      <section className="rounded-[20px] border border-[#E5E7EB] p-5 md:p-7 space-y-5">
        <p className="flex gap-3 text-[#374151]"><MapPin weight="regular" className="w-5 h-5 shrink-0 text-[#168A4A]" />{SITE_CONFIG.address}</p>
        <p className="flex gap-3 text-[#374151]"><Phone weight="regular" className="w-5 h-5 shrink-0" /><span>Bookings: {SITE_CONFIG.bookingsPhone}</span></p>
        <p className="flex gap-3 text-[#374151]"><Phone weight="regular" className="w-5 h-5 shrink-0" /><span>Other contact: {SITE_CONFIG.otherContact}</span></p>
        <p className="flex gap-3 text-[#374151]"><Envelope weight="regular" className="w-5 h-5 shrink-0" /><span>{SITE_CONFIG.email}</span></p>
        <div className="flex flex-wrap gap-3 pt-2">
          <a href={SITE_CONFIG.phoneHref} className="btn-primary-yellow px-5 inline-flex min-h-[44px] items-center gap-2"><Phone weight="regular" className="w-4 h-4" />Call</a>
          <a href={SITE_CONFIG.whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-secondary-outline px-5 inline-flex min-h-[44px] items-center gap-2"><WhatsappLogo weight="regular" className="w-4 h-4" />WhatsApp</a>
          <a href={`mailto:${SITE_CONFIG.email}`} className="btn-secondary-outline px-5 inline-flex min-h-[44px] items-center gap-2"><Envelope weight="regular" className="w-4 h-4" />Email</a>
          <a href={SITE_CONFIG.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary-outline px-5 inline-flex min-h-[44px] items-center gap-2"><MapPin weight="regular" className="w-4 h-4" />Get directions</a>
        </div>
      </section>
    </div>
  );
}
