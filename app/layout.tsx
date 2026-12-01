import './globals.css';
import type {Metadata, Viewport} from 'next';
import type {ReactNode} from 'react';
import {Nunito_Sans, Plus_Jakarta_Sans} from 'next/font/google';

const nunito = Nunito_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PawSafe — Community Animal Reporting',
  description: 'Report stray animals, track lost and found pets, and help reunite paws across your community.',
};

export const viewport: Viewport = {
  themeColor: '#24583e',
};

export default function Layout({children}: {children: ReactNode}) {
  return (
    <html lang="en" className={`${nunito.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-cream font-sans text-base text-ink antialiased selection:bg-forest/15 selection:text-forest">
        {children}
      </body>
    </html>
  );
}
