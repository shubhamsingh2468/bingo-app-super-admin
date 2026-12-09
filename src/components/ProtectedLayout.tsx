'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import { AdminLiveProvider } from '@/context/live';
import { useAuth } from '@/context/auth';

export function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, pathname, router]);

  if (loading || !user) {
    return <main className="full-screen-loading"><span className="spinner" />Checking admin session…</main>;
  }

  return (
    <AdminLiveProvider>
      <AdminShell>{children}</AdminShell>
    </AdminLiveProvider>
  );
}
