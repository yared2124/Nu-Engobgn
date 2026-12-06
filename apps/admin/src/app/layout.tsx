import type { Metadata } from 'next';
import React from 'react';
import { AdminShell } from '@/components/AdminShell';
import { AdminProvider } from '@/data/adminStore';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nu Engobgn • Admin Portal',
  description: 'Ethiopia Tourism & Travel Guide Administration Dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <AdminProvider>
          <AdminShell>{children}</AdminShell>
        </AdminProvider>
      </body>
    </html>
  );
}

