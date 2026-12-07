'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api } from '@/src/lib/api';

function ResetPasswordForm() {
  const sp = useSearchParams();
  const token = sp.get('token') || '';
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = `Reset password | ${SITE_CONFIG.hotelName}`;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setLoading(true);
    try {
      const res = await api.auth.changePassword({
        currentPassword: 'demo',
        newPassword: password,
      });
      setMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Set a new password</h1>
        {!token ? (
          <p className="text-sm text-[#6B7280]">
            In demo mode, any password works directly on{' '}
            <Link href="/signin" className="underline font-medium text-[#1A1A1A]">
              Sign in
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-sm text-[#991B1B]">
                {error}
              </div>
            )}
            {msg && (
              <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-sm text-[#166534]">
                {msg}{' '}
                <Link href="/signin" className="font-bold underline ml-1">
                  Sign in now
                </Link>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                New password
              </label>
              <div className="relative flex items-center">
                <input
                  suppressHydrationWarning
                  required
                  minLength={4}
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-2xl border border-[#D1D5DB] text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2 w-10 h-10 inline-flex items-center justify-center text-[#6B7280] cursor-pointer"
                >
                  {show ? <EyeSlash weight="regular" className="w-4 h-4" /> : <Eye weight="regular" className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary-yellow w-full py-3 text-sm cursor-pointer">
              {loading ? 'Updating...' : 'Save new password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh] flex items-center justify-center text-sm text-[#6B7280]">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
