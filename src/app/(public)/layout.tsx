import React from 'react';
import { PublicHeader, PublicFooter } from '@/components/layouts/PublicLayout';

export default function PublicGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-[var(--sys-bg-primary)] text-[var(--sys-text-primary)] transition-colors duration-300">
      <PublicHeader />
      <main className="flex-1 pt-16">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
