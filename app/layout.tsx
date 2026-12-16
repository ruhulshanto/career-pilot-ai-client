import type { Metadata } from 'next';

import { Inter } from 'next/font/google';

import '@/app/globals.css';
import { AppProvider } from '@/shared/providers/app-provider';

import { Toaster } from '@/shared/components/ui/toaster';

const fontSans = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Career Pilot AI',
  description: 'AI-powered career development, resume analysis, and job tracking platform'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontSans.variable} suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <AppProvider>
          {children}
          <Toaster />
        </AppProvider>
      </body>
    </html>
  );
}
