import type { Metadata } from 'next';
import { MapPin } from '@phosphor-icons/react/ssr';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Nearby places',
  description: `Waterfalls and hospitals near ${SITE_CONFIG.propertyName}.`,
};

export default function NearbyPlacesPage() {
  const places = [
    ['Viripara Waterfall', '7.8 km'],
    ['Valara Waterfalls', '11.9 km'],
    ['Cheeyappara Waterfalls', '12.1 km'],
    ['Meridian Hospital', '13.2 km'],
    ['Kurians Hospital', '13.3 km'],
  ];
  return (
    <div className="max-w-[800px] mx-auto px-4 md:px-6 py-12 md:py-16 space-y-6">
      <header>
        <h1 className="text-3xl md:text-[38px] font-bold text-[#1A1A1A]">Nearby places</h1>
        <p className="mt-3 text-base text-[#374151]">Explore attractions and essential services near {SITE_CONFIG.propertyName}.</p>
      </header>
      <section className="grid sm:grid-cols-2 gap-3">
        {places.map(([name, distance]) => (
          <article key={name} className="rounded-[16px] border border-[#E5E7EB] p-5 flex items-start gap-3">
            <MapPin weight="regular" className="w-5 h-5 shrink-0 text-[#168A4A]" />
            <div>
              <h2 className="font-bold text-[#1A1A1A]">{name}</h2>
              <p className="mt-1 text-sm text-[#6B7280]">{distance}</p>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
