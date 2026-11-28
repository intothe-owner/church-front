import type { Metadata, Viewport } from 'next';
import BottomNav from '@/components/BottomNav';
import './globals.css';

export const metadata: Metadata = {
  title: '구역 출석 보고',
  description: '교회 구역 관리 및 예배 출석 보고 시스템',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="bg-slate-100 text-slate-900 antialiased">
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white pb-16 shadow-sm">
          {children}
          <BottomNav />
        </div>
      </body>
    </html>
  );
}