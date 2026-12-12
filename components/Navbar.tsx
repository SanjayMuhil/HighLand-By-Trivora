'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CaretDown, Heart, List, ShieldCheck, SignOut, SquaresFour, X } from '@phosphor-icons/react';
import { COMPANY_LINKS, SITE_CONFIG } from '@/src/config';
import { isAdminUser } from '@/src/lib/auth';
import { getDefaultRouteForRole } from '@/src/lib/permissions';
import { useAuth } from './AuthProvider';
import { Logo } from './Logo';
import { NotificationBell } from './NotificationBell';

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const supportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (supportRef.current && !supportRef.current.contains(e.target as Node)) {
        setSupportOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        setSupportOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSignOut = async () => {
    await logout();
    setAccountOpen(false);
    setMobileOpen(false);
    router.push('/');
    router.refresh();
  };

  const admin = isAdminUser(user);
  const dashboardHref = user ? getDefaultRouteForRole(user.role) : '/dashboard';
  const dashboardLabel = admin
    ? 'Admin Dashboard'
    : user?.role === 'HOSPITALITY'
    ? 'Housekeeping Panel'
    : user?.role === 'SECURITY'
    ? 'Security Panel'
    : 'My bookings';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 h-[68px] bg-white border-b border-[#F3F4F6] transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_4px_20px_rgba(0,0,0,0.08)]' : ''
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className={`max-w-[1200px] mx-auto h-full px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 ${
          SITE_CONFIG.navbarTitleOnRight ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <Link href="/" aria-label="HighLand By Trivora Home" className="min-h-[44px] py-1 flex items-center shrink-0">
          <Logo size="sm" />
        </Link>

        {/* Desktop & Tablet Controls */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <div className="relative" ref={supportRef}>
            <button
              type="button"
              onClick={() => setSupportOpen((open) => !open)}
              aria-expanded={supportOpen}
              aria-haspopup="menu"
              className="text-sm font-medium text-[#374151] hover:text-[#1A1A1A] px-3 py-2 min-h-[44px] inline-flex items-center gap-1 rounded-full hover:bg-[#F9FAFB] transition-colors cursor-pointer"
            >
              Support
              <CaretDown weight="regular" className="w-4 h-4" />
            </button>
            <AnimatePresence>
              {supportOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.15 }}
                  role="menu"
                  className="absolute right-0 mt-2 w-56 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl py-1.5 z-50"
                >
                  <Link href="/support" role="menuitem" onClick={() => setSupportOpen(false)} className="flex min-h-[44px] items-center px-4 text-sm text-[#374151] hover:bg-[#F9FAFB]">
                    Help Center
                  </Link>
                  {COMPANY_LINKS.map((link) => (
                    <Link key={link.href} href={link.href} role="menuitem" onClick={() => setSupportOpen(false)} className="flex min-h-[44px] items-center px-4 text-sm text-[#374151] hover:bg-[#F9FAFB]">
                      {link.label}
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <NotificationBell />

          {user ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="btn-secondary-outline px-4 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#FFC83D] text-[#1A1A1A] text-xs font-bold inline-flex items-center justify-center shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[130px] truncate font-semibold text-[#1A1A1A]">
                  {user.name}
                </span>
                <CaretDown weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.15 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl py-1.5 z-50"
                  >
                      <Link
                        href={dashboardHref}
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#374151] hover:bg-[#F9FAFB] hover:text-[#1A1A1A]"
                      >
                        {admin ? (
                          <ShieldCheck weight="regular" className="w-4 h-4 text-[#168A4A]" />
                        ) : (
                          <SquaresFour weight="regular" className="w-4 h-4 text-[#6B7280]" />
                        )}
                        {dashboardLabel}
                      </Link>
                      <Link
                        href="/saved"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#374151] hover:bg-[#F9FAFB] hover:text-[#1A1A1A]"
                      >
                        <Heart weight="regular" className="w-4 h-4 text-[#6B7280]" />
                        Saved
                      </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#374151] hover:bg-[#F9FAFB] hover:text-[#1A1A1A] cursor-pointer text-left border-t border-[#F3F4F6] mt-1"
                    >
                      <SignOut weight="regular" className="w-4 h-4 text-[#6B7280]" />
                      Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              href="/signin"
              className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center justify-center"
            >
              Sign in
            </Link>
          )}
        </div>

        {/* Mobile Actions: Bell (if logged in) + Hamburger */}
        <div className="sm:hidden flex items-center gap-1.5 shrink-0">
          <NotificationBell />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full border border-[#E5E7EB] text-[#1A1A1A] hover:bg-[#F9FAFB] cursor-pointer"
          >
            {mobileOpen ? (
              <X weight="regular" className="w-5 h-5" />
            ) : (
              <List weight="regular" className="w-5 h-5" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile slide-down menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="sm:hidden bg-white border-b border-[#E5E7EB] shadow-lg px-4 py-4 space-y-2.5"
          >
            <div className="w-full">
              <button
                type="button"
                onClick={() => setSupportOpen((open) => !open)}
                aria-expanded={supportOpen}
                aria-haspopup="menu"
                className="w-full min-h-[48px] px-4 rounded-xl text-sm font-medium text-[#1A1A1A] hover:bg-[#F9FAFB] flex items-center justify-between"
              >
                Support
                <CaretDown weight="regular" className={`w-4 h-4 transition-transform ${supportOpen ? 'rotate-180' : ''}`} />
              </button>
              {supportOpen && (
                <div role="menu" className="w-full px-2 pb-1">
                  <Link href="/support" role="menuitem" onClick={() => { setSupportOpen(false); setMobileOpen(false); }} className="flex min-h-[48px] w-full items-center px-4 text-sm text-[#374151]">
                    Help Center
                  </Link>
                  {COMPANY_LINKS.map((link) => (
                    <Link key={link.href} href={link.href} role="menuitem" onClick={() => { setSupportOpen(false); setMobileOpen(false); }} className="flex min-h-[48px] w-full items-center px-4 text-sm text-[#374151]">
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary-yellow w-full py-2.5 text-sm flex items-center justify-center gap-2"
                >
                  {admin ? <ShieldCheck weight="regular" className="w-4 h-4" /> : <SquaresFour weight="regular" className="w-4 h-4" />}
                  {dashboardLabel} ({user.name})
                </Link>
                <Link
                  href="/saved"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary-outline w-full py-2.5 text-sm flex items-center justify-center gap-2"
                >
                  <Heart weight="regular" className="w-4 h-4" />
                  Saved
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-secondary-outline w-full py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SignOut weight="regular" className="w-4 h-4" />
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/signin"
                onClick={() => setMobileOpen(false)}
                className="btn-primary-yellow w-full py-2.5 text-sm flex items-center justify-center"
              >
                Sign in
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
