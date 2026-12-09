import type { Metadata } from 'next';
import { AuthProvider } from '@/context/auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'GOOD BINGO | Super Admin',
  description: 'GOOD BINGO operations dashboard.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
