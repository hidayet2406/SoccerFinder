import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Instrument_Serif } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/AppProviders';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
});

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
      className={`scroll-smooth ${plusJakartaSans.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <body className="selection:bg-emerald-500/25">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
