'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  CreditCard,
  Envelope,
  House,
  Lock,
  MagnifyingGlass,
  Phone,
  Receipt,
  Shield,
  Tag,
  User,
  Warning,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { SAMPLE_HELP_ARTICLES, SAMPLE_HELP_CATEGORIES } from '@/src/data/help';
import { useAuth } from './AuthProvider';

function HelpIcon({ icon }: { icon: string }) {
  const cls = 'w-5 h-5 text-[#1A1A1A]';
  switch (icon) {
    case 'calendar':
      return <CalendarCheck weight="regular" className={cls} />;
    case 'receipt':
      return <Receipt weight="regular" className={cls} />;
    case 'home':
      return <House weight="regular" className={cls} />;
    case 'credit-card':
      return <CreditCard weight="regular" className={cls} />;
    case 'user':
      return <User weight="regular" className={cls} />;
    case 'shield':
      return <Shield weight="regular" className={cls} />;
    case 'lock':
      return <Lock weight="regular" className={cls} />;
    case 'alert-triangle':
      return <Warning weight="regular" className={cls} />;
    default:
      return <Tag weight="regular" className={cls} />;
  }
}

export function SupportClient() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [hideSignInCard, setHideSignInCard] = useState(false);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return SAMPLE_HELP_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
    );
  }, [query]);

  const popularArticles = useMemo(
    () => SAMPLE_HELP_ARTICLES.filter((a) => a.isPopular),
    []
  );

  const greetingName = user ? user.name.split(' ')[0] : 'Traveler';

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-12">
      <section className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Help Center</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1A1A1A]">Hi, {greetingName}</h1>
        <p className="text-lg text-[#374151]">How can we help?</p>

        <div className="relative max-w-2xl">
          <MagnifyingGlass
            weight="regular"
            className="w-5 h-5 text-[#6B7280] absolute left-4 top-1/2 -translate-y-1/2"
          />
          <input
            suppressHydrationWarning
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles (UPI, UTR, check-in, GST, airport, invoice)..."
            aria-label="Search help articles"
            className="w-full min-h-[50px] pl-12 pr-4 rounded-full border border-[#D1D5DB] bg-white text-sm sm:text-base text-[#1A1A1A]"
          />
        </div>

        {searchResults !== null && (
          <div className="max-w-2xl rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-2 shadow-sm">
            <p className="text-xs font-semibold text-[#6B7280]">
              {searchResults.length} {searchResults.length === 1 ? 'article' : 'articles'} found
            </p>
            {searchResults.length === 0 ? (
              <p className="text-sm text-[#374151]">
                No articles matched &ldquo;{query}&rdquo;. Browse help topics below or contact our desk.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {searchResults.map((art) => (
                  <li key={art.slug} className="py-2.5">
                    <Link
                      href={`/support/article/${art.slug}`}
                      className="block hover:bg-[#FAFAFA] rounded-xl p-2 -mx-2"
                    >
                      <p className="text-sm font-bold text-[#1A1A1A]">{art.title}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{art.summary}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {!user && !hideSignInCard && (
        <section className="rounded-[20px] bg-[#FFF8E1] border border-[#E6C79C] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <h2 className="text-xl font-bold text-[#1A1A1A]">Sign in for customized help</h2>
            <p className="mt-1 text-sm text-[#374151]">
              View your bookings, upload payment screenshots, and download GST invoices in one dashboard.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/signin"
              className="btn-primary-yellow px-6 py-2.5 text-sm inline-flex items-center justify-center"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={() => setHideSignInCard(true)}
              className="text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px] cursor-pointer"
            >
              Not right now
            </button>
          </div>
        </section>
      )}

      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-[#1A1A1A]">Explore help articles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SAMPLE_HELP_CATEGORIES.map((cat) => {
            const count = SAMPLE_HELP_ARTICLES.filter((a) => a.categorySlug === cat.slug).length;
            return (
              <Link
                key={cat.slug}
                href={`/support/${cat.slug}`}
                className="rounded-[16px] border border-[#E5E7EB] bg-white p-5 hover:border-[#FFC83D] hover:-translate-y-0.5 hover:shadow-md transition-all flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#FFF8E1] flex items-center justify-center shrink-0">
                  <HelpIcon icon={cat.icon} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1A1A1A]">{cat.name}</h3>
                  <p className="text-xs sm:text-sm text-[#6B7280] mt-1">{cat.description}</p>
                  <p className="text-xs font-medium text-[#374151] mt-2">{count} articles</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 pt-6 border-t border-[#E5E7EB]">
        <h2 className="text-xl font-bold text-[#1A1A1A]">Popular help articles</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {popularArticles.map((art) => (
            <Link
              key={art.slug}
              href={`/support/article/${art.slug}`}
              className="rounded-[16px] border border-[#E5E7EB] p-4 hover:bg-[#FAFAFA] flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-[#1A1A1A]">{art.title}</p>
                <p className="text-xs text-[#6B7280] mt-0.5">{art.summary}</p>
              </div>
              <span className="text-xs font-medium text-[#374151] underline shrink-0">Read</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="contact" className="scroll-mt-24 pt-8 border-t border-[#E5E7EB] space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A1A]">Contact us</h2>
          <p className="text-sm text-[#6B7280] mt-1">{SITE_CONFIG.supportHours}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href={SITE_CONFIG.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-[16px] border border-[#E5E7EB] p-5 hover:shadow-md transition-shadow flex items-start gap-3.5"
          >
            <div className="w-11 h-11 rounded-full bg-[#DCFCE7] text-[#168A4A] flex items-center justify-center shrink-0">
              <WhatsappLogo weight="regular" className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1A1A1A]">WhatsApp</h3>
              <p className="text-xs text-[#6B7280] mt-1">Booking desk &amp; arrival help</p>
              <p className="text-sm font-bold text-[#168A4A] mt-2">+{SITE_CONFIG.whatsapp}</p>
            </div>
          </a>

          <div className="rounded-[16px] border border-[#E5E7EB] p-5 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#FFF8E1] text-[#1A1A1A] flex items-center justify-center shrink-0">
              <Phone weight="regular" className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1A1A1A]">Phone</h3>
              <p className="text-xs text-[#6B7280] mt-1">24-hour property desk</p>
              <p className="text-sm font-bold text-[#1A1A1A] mt-2">
                <a href={SITE_CONFIG.phoneHref} className="underline">
                  Bookings: {SITE_CONFIG.bookingsPhone}
                </a>
              </p>
              <p className="text-xs text-[#374151] mt-0.5">
                <a href={SITE_CONFIG.otherContactHref} className="underline">
                  Other: {SITE_CONFIG.otherContact}
                </a>
              </p>
            </div>
          </div>

          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="rounded-[16px] border border-[#E5E7EB] p-5 hover:shadow-md transition-shadow flex items-start gap-3.5"
          >
            <div className="w-11 h-11 rounded-full bg-[#F3F4F6] text-[#1A1A1A] flex items-center justify-center shrink-0">
              <Envelope weight="regular" className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1A1A1A]">Email</h3>
              <p className="text-xs text-[#6B7280] mt-1">Invoices &amp; group bookings</p>
              <p className="text-sm font-bold text-[#1A1A1A] mt-2 break-all">{SITE_CONFIG.email}</p>
            </div>
          </a>
        </div>
      </section>
    </div>
  );
}
