import type { Metadata } from 'next';
import { Airplane, Bus, MapPin } from '@phosphor-icons/react/ssr';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'How to reach us',
  description: `Travel information and directions to ${SITE_CONFIG.propertyName}.`,
};

export default function HowToReachPage() {
  const distances = [
    { icon: Airplane, label: 'Cochin International Airport (COK)', value: '56.8 km' },
    { icon: Airplane, label: 'Coimbatore International Airport (CJB)', value: '101.4 km' },
    { icon: Bus, label: 'Town Bus Station', value: '17.0 km' },
  ];
  return (
    <div className="max-w-[800px] mx-auto px-4 md:px-6 py-12 md:py-16 space-y-6">
      <header>
        <h1 className="text-3xl md:text-[38px] font-bold text-[#1A1A1A]">How to reach us</h1>
        <p className="mt-3 text-base text-[#374151]">{SITE_CONFIG.address}</p>
      </header>
      <section className="grid gap-3">
        {distances.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3 rounded-[16px] border border-[#E5E7EB] p-4">
            <Icon weight="regular" className="w-5 h-5 text-[#168A4A]" />
            <span className="flex-1 text-sm font-medium text-[#374151]">{label}</span>
            <strong className="text-sm text-[#1A1A1A]">{value}</strong>
          </div>
        ))}
      </section>
      <section className="rounded-[16px] bg-[#FAFAFA] border border-[#E5E7EB] p-5 space-y-3 text-sm text-[#374151]">
        <p className="flex items-center gap-2"><MapPin weight="regular" className="w-5 h-5 text-[#168A4A]" />Car park on-site</p>
        <p className="flex items-center gap-2"><Airplane weight="regular" className="w-5 h-5 text-[#168A4A]" />Airport transfer available on request (additional charges may apply)</p>
        <p>Distances are straight-line distances; actual travel distances may vary.</p>
      </section>
      <a href={SITE_CONFIG.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary-yellow px-6 inline-flex min-h-[44px] items-center gap-2">
        <MapPin weight="regular" className="w-4 h-4" />Open in Google Maps
      </a>
    </div>
  );
}
