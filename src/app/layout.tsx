import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Barlow_Condensed } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/AppProviders';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin', 'latin-ext'],
  weight: ['700'],
  style: ['italic'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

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
      className={`scroll-smooth ${plusJakartaSans.variable} ${barlowCondensed.variable}`}
      suppressHydrationWarning
    >
      <body className="selection:bg-emerald-500/25">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
