import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Barlow, Barlow_Condensed, Figtree } from 'next/font/google';
import AppShell from '@/components/AppShell';
import ErrorReporter from '@/components/ErrorReporter';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

/**
 * Barlow takes its shapes from road signs and licence plates, which suits a
 * car-swap site. One family in two widths: Barlow for reading, Barlow
 * Condensed for headlines and the doplata figures.
 */
const body = Barlow({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const display = Barlow_Condensed({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

/** Listing cards are set in Figtree, from the approved card sketch. */
const card = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--font-card', display: 'swap' });

const title = 'Zamena automobila uz doplatu, trampa auta u Srbiji | AutoTrampa';
const description =
  'Ponudi svoj auto u zamenu za drugi, bez prodaje. Kod svakog oglasa vidiš ko kome doplaćuje i dogovaraš se direktno sa vlasnikom, bez provizije.';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://autotrampa.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: '%s · AutoTrampa',
  },
  description,
  applicationName: 'AutoTrampa',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'AutoTrampa',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: true },
  openGraph: {
    type: 'website',
    locale: 'sr_RS',
    siteName: 'AutoTrampa',
    title,
    description,
  },
  twitter: { card: 'summary_large_image', title, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#080F1E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

/**
 * Applies the stored theme before first paint so the app never flashes the
 * wrong background. Kept inline and dependency-free on purpose.
 */
const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('autotrampa_theme');
    var theme = stored === 'dark' ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', theme === 'dark');
  } catch (e) {
    document.documentElement.classList.remove('dark');
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr" className={`${body.variable} ${display.variable} ${card.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-app font-sans text-app-primary antialiased">
        <AppShell>{children}</AppShell>
        <ErrorReporter />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
