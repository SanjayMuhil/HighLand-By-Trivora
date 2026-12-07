import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Figtree } from 'next/font/google';
import { SITE_CONFIG } from '@/src/config';
import { AuthProvider } from '@/components/AuthProvider';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { WelcomeModal } from '@/components/WelcomeModal';
import './globals.css';

// Single font variable so typeface can be swapped in one line.
const siteFont = Figtree({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-site',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_CONFIG.hotelName} | ${SITE_CONFIG.propertyName}, Munnar`,
    template: `%s | ${SITE_CONFIG.hotelName}`,
  },
  description: `Book ${SITE_CONFIG.propertyName} at ${SITE_CONFIG.address}. Bookings: ${SITE_CONFIG.bookingsPhone}, Other: ${SITE_CONFIG.otherContact}.`,
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '48x48' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: SITE_CONFIG.hotelName,
    title: `${SITE_CONFIG.hotelName} | ${SITE_CONFIG.propertyName}, Munnar`,
    description: `${SITE_CONFIG.address}. Bookings: ${SITE_CONFIG.bookingsPhone}, Other: ${SITE_CONFIG.otherContact}.`,
    images: [
      {
        url: '/logo/og-image.png',
        width: 1200,
        height: 630,
        alt: `${SITE_CONFIG.hotelName} — ${SITE_CONFIG.propertyName}, Munnar`,
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lodgingSchema = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: `${SITE_CONFIG.propertyName} — ${SITE_CONFIG.brandName}`,
    description: SITE_CONFIG.shortTagline,
    url: siteUrl,
    telephone: SITE_CONFIG.bookingsPhone,
    email: SITE_CONFIG.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE_CONFIG.address,
      addressLocality: 'Munnar',
      addressRegion: 'Kerala',
      postalCode: '685565',
      addressCountry: 'IN',
    },
    hasMap: SITE_CONFIG.googleMapsUrl,
    priceRange: '₹₹',
  };

  return (
    <html lang="en-IN" className={`${siteFont.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-white text-[#374151]" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(lodgingSchema) }}
        />
        <AuthProvider>
          <Navbar />
          <main className="flex-1 pt-[68px]">{children}</main>
          <Footer />
          <Suspense fallback={null}>
            <WelcomeModal />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
