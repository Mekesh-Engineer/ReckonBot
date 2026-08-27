'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AdminDashboard } from '@/components/layouts/AdminDashboard';
import { useTelemetry } from '@/hooks/useTelemetry';
import { useAuthStore } from '@/store/authStore';

export default function AdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  // Active 10Hz telemetry listener across all admin views
  useTelemetry();

  // Auth Protection Guard
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--sys-bg-primary)] text-[var(--sys-text-primary)] transition-colors duration-300 text-slate-200">
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
          Verifying Admin Authorization...
        </div>
      </div>
    );
  }

  return (
    <AdminDashboard>
      {children}
    </AdminDashboard>
  );
}

