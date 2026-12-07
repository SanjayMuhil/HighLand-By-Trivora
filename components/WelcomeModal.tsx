'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, Tag, X } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { useAuth } from './AuthProvider';

const STORAGE_KEY = 'hbt_welcome_dismissed';

export function WelcomeModal() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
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

            <div className="w-12 h-12 rounded-2xl bg-[#FFF8E1] border border-[#E6C79C] mx-auto mb-4 flex items-center justify-center">
              <Tag weight="regular" className="w-6 h-6 text-[#1A1A1A]" />
            </div>

            {showBenefitsModal ? (
              <div className="text-left space-y-4">
                <h2 id="welcome-modal-title" className="text-xl font-bold text-[#1A1A1A] text-center">
                  Member Benefits at {SITE_CONFIG.brandName}
                </h2>
                <ul className="space-y-2.5 text-sm text-[#374151]">
                  {[
                    `Instant access to book stays at ${SITE_CONFIG.propertyName}, Mankulam`,
                    'Track UPI payment status & downloadable GST invoices from /dashboard',
                    'Manage reservations, check-in details, and support in one place',
                    'Direct phone & WhatsApp access to 9498497100',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle weight="regular" className="w-4 h-4 text-[#168A4A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 flex flex-col gap-2.5">
                  <Link
                    href="/signin"
                    onClick={dismiss}
                    className="btn-primary-yellow w-full py-3 text-sm inline-flex items-center justify-center"
                  >
                    Sign in to continue
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowBenefitsModal(false)}
                    className="text-xs text-[#6B7280] underline underline-offset-2 hover:text-[#1A1A1A] py-2 cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h2 id="welcome-modal-title" className="text-2xl font-bold text-[#1A1A1A] leading-snug">
                  Welcome to {SITE_CONFIG.brandName}
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-[#374151] leading-relaxed">
                  Book your stay directly at {SITE_CONFIG.propertyName} in Mankulam, Munnar and access GST invoices anytime.
                </p>

                <div className="mt-6 flex flex-col gap-3">
                  <Link
                    href="/signin"
                    onClick={dismiss}
                    className="btn-primary-yellow w-full px-6 py-3 text-base inline-flex items-center justify-center"
                  >
                    Sign in
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowBenefitsModal(true)}
                    className="btn-secondary-outline w-full px-6 py-3 text-sm inline-flex items-center justify-center cursor-pointer"
                  >
                    Learn more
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
