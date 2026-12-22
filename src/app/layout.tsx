import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/components/AppProviders';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'SoccerFinder — Bakıda Təcili Mini-Futbol Oyunçusu Tap',
  description:
    'Son dəqiqə ləğvlərinə görə mini-futbol oyunun yarımçıq qalmasın. Bakıdakı açıq oyunları gör, meydança rezerv et, qapıçı tap.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="az"
      data-theme="light"
      className="scroll-smooth"
      suppressHydrationWarning
    >
      <body className="selection:bg-emerald-500/25">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
