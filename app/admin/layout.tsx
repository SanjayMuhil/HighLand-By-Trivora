'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { canAccessAdminArea, getDefaultRouteForRole } from '@/src/lib/permissions';
import { useAuth } from '@/components/AuthProvider';
import { AdminAlarmProvider } from '@/components/admin/AdminAlarmProvider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/signin?redirect=/admin');
      return;
    }
    if (!canAccessAdminArea(user)) {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [loading, user, router]);

  if (loading || !user || !canAccessAdminArea(user)) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
        {loading
          ? 'Checking session...'
          : !user
          ? 'Redirecting to sign in...'
          : 'Redirecting...'}
      </div>
    );
  }

  return <AdminAlarmProvider>{children}</AdminAlarmProvider>;
}
