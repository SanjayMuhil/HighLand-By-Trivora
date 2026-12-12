'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Envelope, Eye, EyeSlash, Lock } from '@phosphor-icons/react';
import { IS_DEMO_MODE, SITE_CONFIG } from '@/src/config';
import { api } from '@/src/lib/api';
import { DEMO_AUTH_HINT_TEXT, DEMO_STAFF_ACCOUNTS, DEMO_USER_EMAIL, shouldShowDemoHint } from '@/src/lib/auth';
import { canAccessAdminArea, getDefaultRouteForRole } from '@/src/lib/permissions';
import { AuthUser, useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';

function SignInContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { setUser } = useAuth();
  const redirectTarget = sp.get('redirect') || '';

  const [step, setStep] = useState<'EMAIL' | 'LOGIN' | 'REGISTER' | 'FORGOT'>('EMAIL');
  const [email, setEmail] = useState('');
  const [resolvedEmail, setResolvedEmail] = useState<string | null>(null);
  const [firstNameHint, setFirstNameHint] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [demoAccountsOpen, setDemoAccountsOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Sign in | ${SITE_CONFIG.hotelName}`;
  }, []);

  const navigateAfterAuth = (user: AuthUser) => {
    if (redirectTarget && redirectTarget.startsWith('/')) {
      if (redirectTarget.startsWith('/admin') && canAccessAdminArea(user)) {
        router.push(redirectTarget);
        return;
      }
      if (redirectTarget.startsWith('/staff/housekeeping') && (user.role === 'HOSPITALITY' || canAccessAdminArea(user))) {
        router.push(redirectTarget);
        return;
      }
      if (redirectTarget.startsWith('/staff/security') && (user.role === 'SECURITY' || canAccessAdminArea(user))) {
        router.push(redirectTarget);
        return;
      }
      if (!redirectTarget.startsWith('/admin') && !redirectTarget.startsWith('/staff') && user.role === 'CUSTOMER') {
        router.push(redirectTarget);
        return;
      }
    }
    router.push(getDefaultRouteForRole(user.role));
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const cleanInput = email.trim();
    if (!cleanInput) {
      setError('Please enter your email or staff name.');
      return;
    }
    if (cleanInput.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanInput.toLowerCase())) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.auth.checkEmail(cleanInput);
      setFirstNameHint(res.firstName);
      setResolvedEmail(res.resolvedEmail || cleanInput.toLowerCase());
      // In demo mode, known accounts and valid new emails go straight to password entry
      setStep(IS_DEMO_MODE || res.exists ? 'LOGIN' : 'REGISTER');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to verify account.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const identifier = resolvedEmail || email.trim().toLowerCase();
    setLoading(true);
    try {
      const res = await api.auth.login({
        email: identifier,
        password: password || 'demo',
      });
      setUser(res.user);
      navigateAfterAuth(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setLoading(true);
    try {
      const res = await api.auth.register({
        email: cleanEmail,
        name: name.trim(),
        password: password || 'demo',
        phone: phone.trim() || undefined,
      });
      setUser(res.user);
      navigateAfterAuth(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await api.auth.forgotPassword(email.trim().toLowerCase());
      setInfoMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request password reset right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[440px] bg-white rounded-[20px] border border-[#E5E7EB] shadow-[0_12px_40px_rgba(0,0,0,0.06)] p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Logo size="sm" showSubtitleOnMobile />
          {step !== 'EMAIL' && (
            <button
              type="button"
              onClick={() => {
                setStep('EMAIL');
                setError(null);
                setInfoMsg(null);
                setPassword('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#374151] hover:text-[#1A1A1A] min-h-[36px] cursor-pointer"
            >
              <ArrowLeft weight="regular" className="w-4 h-4" />
              Change email
            </button>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A]">
            {step === 'FORGOT'
              ? 'Reset your password'
              : step === 'LOGIN'
              ? `Sign in${firstNameHint ? `, ${firstNameHint}` : ''}`
              : step === 'REGISTER'
              ? 'Create your account'
              : 'Sign in or create an account'}
          </h1>
          <p className="mt-1.5 text-sm text-[#6B7280]">
            {step === 'LOGIN'
              ? `Continue as ${resolvedEmail || email.trim()}`
              : 'Manage bookings, submit UPI payment proof, and download GST invoices.'}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {infoMsg && (
          <div className="rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-3 text-sm text-[#166534]">
            {infoMsg}
          </div>
        )}

        {step === 'EMAIL' && (
          <form onSubmit={handleContinue} className="space-y-4">
            <div>
              <label htmlFor="signin-email" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Email or staff name
              </label>
              <div className="relative flex items-center">
                <Envelope weight="regular" className="w-4 h-4 text-[#6B7280] absolute left-3.5" />
                <input
                  suppressHydrationWarning
                  id="signin-email"
                  required
                  type="text"
                  inputMode="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="highland@gmail.com or Staff Name"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl border border-[#D1D5DB] text-sm text-[#1A1A1A]"
                />
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full">
              {loading ? 'Checking...' : 'Continue'}
            </Button>
          </form>
        )}

        {step === 'LOGIN' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label htmlFor="signin-password" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock weight="regular" className="w-4 h-4 text-[#6B7280] absolute left-3.5" />
                <input
                  suppressHydrationWarning
                  id="signin-password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[46px] pl-10 pr-12 rounded-2xl border border-[#D1D5DB] text-sm text-[#1A1A1A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#6B7280] hover:text-[#1A1A1A] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeSlash weight="regular" className="w-4 h-4" />
                  ) : (
                    <Eye weight="regular" className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStep('FORGOT');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="text-xs text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A] cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-yellow w-full py-3 text-base cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        )}

        {step === 'REGISTER' && (
          <form onSubmit={handleCreateAccount} className="space-y-3.5">
            <label className="block text-xs font-semibold text-[#1A1A1A]">
              Full name
              <input
                suppressHydrationWarning
                required
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Arjun Nair"
                className="mt-1 w-full min-h-[46px] px-4 rounded-2xl border border-[#D1D5DB] text-sm font-normal"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1A1A1A]">
              Mobile number (optional)
              <input
                suppressHydrationWarning
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="mt-1 w-full min-h-[46px] px-4 rounded-2xl border border-[#D1D5DB] text-sm font-normal"
              />
            </label>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  suppressHydrationWarning
                  id="reg-password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter a password"
                  className="w-full min-h-[46px] pl-4 pr-12 rounded-2xl border border-[#D1D5DB] text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#6B7280] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeSlash weight="regular" className="w-4 h-4" />
                  ) : (
                    <Eye weight="regular" className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-yellow w-full py-3 text-base cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        )}

        {step === 'FORGOT' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <p className="text-xs text-[#6B7280]">
              Reset instructions for <strong className="text-[#1A1A1A]">{email}</strong>.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary-yellow w-full py-3 text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Checking...' : 'Request reset'}
            </button>
          </form>
        )}

        {shouldShowDemoHint() && (
          <div className="pt-1 space-y-2">
            <p className="text-xs text-[#6B7280]">{DEMO_AUTH_HINT_TEXT}</p>
            <button
              type="button"
              onClick={() => setDemoAccountsOpen((v) => !v)}
              aria-expanded={demoAccountsOpen}
              className="text-xs font-semibold text-[#1A1A1A] underline underline-offset-2 cursor-pointer"
            >
              {demoAccountsOpen ? 'Hide demo accounts' : 'Demo accounts'}
            </button>
            {demoAccountsOpen && (
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-3 space-y-2 text-xs">
                {[...DEMO_STAFF_ACCOUNTS, { email: DEMO_USER_EMAIL, name: 'Demo User (Customer)', role: 'CUSTOMER' as const }].map((acc) => (
                  <div key={acc.email} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1A1A1A] truncate">{acc.name}</p>
                      <p className="text-[11px] text-[#6B7280] truncate">{acc.email}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEmail(acc.email);
                        setResolvedEmail(acc.email);
                        setFirstNameHint(acc.name);
                        setError(null);
                        setStep('LOGIN');
                      }}
                    >
                      Use
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="text-[11px] text-[#6B7280] leading-relaxed pt-2 border-t border-[#E5E7EB]">
          By signing in, you agree with our{' '}
          <Link href="/legal/terms" className="underline text-[#374151]">
            Terms &amp; conditions
          </Link>{' '}
          and{' '}
          <Link href="/legal/privacy" className="underline text-[#374151]">
            Privacy statement
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#6B7280]">
          Loading sign-in...
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
