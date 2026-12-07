import React from 'react';
import Link from 'next/link';
import { Envelope, MapPin, Phone, WhatsappLogo } from '@phosphor-icons/react/ssr';
import { SITE_CONFIG } from '@/src/config';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="bg-white border-t border-[#E5E7EB] text-[#374151] pb-24 md:pb-0">
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 items-start">
          {/* Column 1: Company */}
          <div>
            <h3 className="text-sm font-bold text-[#1A1A1A] mb-3.5">Company</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/company/about"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/company/careers"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Careers
                </Link>
              </li>
              <li>
                <Link
                  href="/company/partnerships"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Partnerships
                </Link>
              </li>
              <li>
                <Link
                  href="/company/feedback"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Feedback
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Stay & Rooms */}
          <div>
            <h3 className="text-sm font-bold text-[#1A1A1A] mb-3.5">{SITE_CONFIG.propertyName}</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href={`/properties/${SITE_CONFIG.propertySlug}`}
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Overview &amp; facilities
                </Link>
              </li>
              <li>
                <Link
                  href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  All 5 room types
                </Link>
              </li>
              <li>
                <Link
                  href="/deals"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Weekend offers
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  My bookings &amp; invoices
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Policies */}
          <div>
            <h3 className="text-sm font-bold text-[#1A1A1A] mb-3.5">Policies</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/legal/privacy"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/cookies"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Cookies
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/terms"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Terms of use
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/accessibility"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Accessibility
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/content-guidelines"
                  className="text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                >
                  Content guidelines
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Directions */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#1A1A1A]">Contact &amp; Location</h3>
            <p className="text-xs text-[#374151] leading-relaxed">{SITE_CONFIG.address}</p>
            <div className="space-y-1.5 text-xs">
              <a
                href={SITE_CONFIG.phoneHref}
                className="flex items-center gap-2 text-[#1A1A1A] underline underline-offset-2 hover:text-[#168A4A]"
              >
                <Phone weight="regular" className="w-4 h-4 shrink-0" />
                <span>Bookings: {SITE_CONFIG.bookingsPhone}</span>
              </a>
              <a
                href={SITE_CONFIG.otherContactHref}
                className="flex items-center gap-2 text-[#1A1A1A] underline underline-offset-2 hover:text-[#168A4A]"
              >
                <Phone weight="regular" className="w-4 h-4 shrink-0" />
                <span>Other: {SITE_CONFIG.otherContact}</span>
              </a>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="flex items-center gap-2 text-[#1A1A1A] underline underline-offset-2 hover:text-[#168A4A]"
              >
                <Envelope weight="regular" className="w-4 h-4 shrink-0" />
                <span>{SITE_CONFIG.email}</span>
              </a>
              <a
                href={SITE_CONFIG.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#168A4A] underline underline-offset-2 font-medium"
              >
                <WhatsappLogo weight="regular" className="w-4 h-4 shrink-0" />
                <span>WhatsApp: +{SITE_CONFIG.whatsapp}</span>
              </a>
            </div>
            <div className="pt-1">
              <a
                href={SITE_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <MapPin weight="regular" className="w-4 h-4 text-[#168A4A]" />
                Get directions
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B7280]">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Logo size="xs" showSubtitleOnMobile />
            <span className="text-[#374151] font-medium">• {SITE_CONFIG.propertyName}</span>
          </Link>
          <p>© 2026 {SITE_CONFIG.brandName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
