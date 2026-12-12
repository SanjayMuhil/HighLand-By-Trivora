'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { useAuth } from './AuthProvider';
import { Button } from './Button';
import { LogoMark } from './Logo';

const STORAGE_KEY = 'hbt_welcome_dismissed';

export function WelcomeModal() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [showBenefitsModal, setShowBenefitsModal] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const isHomePage = pathname === '/';
  const canShow = !loading && !user && isHomePage;

  useEffect(() => {
    if (!canShow) return;
    try {
      const dismissed = sessionStorage.getItem(STORAGE_KEY);
      if (!dismissed) {
        const timer = setTimeout(() => setOpen(true), 1000);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage restrictions
    }
  }, [canShow]);

  const dismiss = useCallback(() => {
    setOpen(false);
    setShowBenefitsModal(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const handleSignOut = async () => {
    await logout();
    dismiss();
    router.push('/');
  };

  useEffect(() => {
    if (!open && !showBenefitsModal) return;

    const prevFocus = document.activeElement as HTMLElement | null;
    const dialogEl = dialogRef.current;

    const getFocusables = () =>
      dialogEl
        ? Array.from(
            dialogEl.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    getFocusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismiss();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusables();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [open, showBenefitsModal, dismiss]);

  return (
    <AnimatePresence>
      {open && canShow && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismiss}
            className="fixed inset-0 bg-black/50"
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-[440px] bg-white rounded-[20px] shadow-2xl border border-[#E5E7EB] p-6 sm:p-8 text-center"
          >
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close welcome popup"
              className="absolute top-3.5 right-3.5 w-11 h-11 rounded-full inline-flex items-center justify-center text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <X weight="regular" className="w-5 h-5" />
            </button>

            <div className="mx-auto mb-4 flex items-center justify-center">
              <LogoMark size={56} />
            </div>

            {showBenefitsModal ? (
              <div className="space-y-5">
                <h2 id="welcome-modal-title" className="text-2xl font-bold text-[#1A1A1A]">
                  Member prices
                </h2>

                <div className="flex flex-col gap-2.5">
                  {user ? (
                    <Button variant="primary" onClick={handleSignOut} className="w-full">
                      Sign out
                    </Button>
                  ) : (
                    <Link
                      href="/signin"
                      onClick={dismiss}
                      className="btn-primary-yellow w-full px-6 py-3 text-base inline-flex items-center justify-center"
                    >
                      Sign in
                    </Link>
                  )}

                  <Button variant="secondary" onClick={dismiss} className="w-full">
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <h2 id="welcome-modal-title" className="text-2xl font-bold text-[#1A1A1A] leading-snug">
                  Welcome to {SITE_CONFIG.brandName}
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-[#374151] leading-relaxed">
                  Sign in to see member-only rates and book direct stays at {SITE_CONFIG.propertyName} in Mankulam, Munnar.
                </p>

                <div className="mt-6 flex flex-col gap-3">
                  {user ? (
                    <Button variant="primary" onClick={handleSignOut} className="w-full">
                      Sign out
                    </Button>
                  ) : (
                    <Link
                      href="/signin"
                      onClick={dismiss}
                      className="btn-primary-yellow w-full px-6 py-3 text-base inline-flex items-center justify-center"
                    >
                      Sign in
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowBenefitsModal(true)}
                    className="text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] py-2 cursor-pointer min-h-[44px]"
                  >
                    Learn more about member benefits
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
