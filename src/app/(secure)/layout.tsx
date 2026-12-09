'use client';

import { ProtectedLayout } from '@/components/ProtectedLayout';

export default function SecureLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <ProtectedLayout>{children}</ProtectedLayout>;
}
