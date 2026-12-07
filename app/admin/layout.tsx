'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isAdminUser } from '@/src/lib/auth';
import { useAuth } from '@/components/AuthProvider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/signin?redirect=/admin');
      return;
    }
    if (!isAdminUser(user)) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  if (loading || !user || !isAdminUser(user)) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
        {loading
          ? 'Checking session...'
          : !user
          ? 'Redirecting to sign in...'
          : 'Redirecting to user dashboard...'}
      </div>
    );
  }

  return <>{children}</>;
}
