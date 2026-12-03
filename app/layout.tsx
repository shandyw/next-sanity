import type { Metadata } from 'next';
import { Suspense } from 'react';
import localFont from 'next/font/local';
import Script from 'next/script';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';
import { siteUrl } from '@/lib/seo';
import { BodyPageClass } from '@/components/BodyPageClass';
const bodyFont = localFont({
  src: '../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2',
  variable: '--font-montserrat',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: true,
});
const editorialSerif = localFont({
  src: '../public/fonts/lora/lora-latin-600-normal.woff2',
  variable: '--font-editorial-serif',
  weight: '600',
  style: 'normal',
  display: 'swap',
  preload: true,
  fallback: ['serif'],
  adjustFontFallback: 'Times New Roman',
});
const editorialScript = localFont({
  src: '../public/fonts/dancing-script/dancing-script-latin-wght-normal.woff2',
  variable: '--font-editorial-script',
  weight: '400 700',
  display: 'swap',
  preload: false,
});
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: 'CurvyGirlReviews', template: '%s | CurvyGirlReviews' },
  description: 'Real Curves. Unfiltered Reviews.',
  icons: { icon: '/img/ico.png' },
  ...(process.env.COMING_SOON_ENABLED === 'true'
    ? { robots: { index: false, follow: false } }
    : {}),
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${editorialSerif.variable} ${editorialScript.variable}`}
    >
      <head>
        <Script id="google-tag-init" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <Script
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-KGRT7XBK"
          strategy="beforeInteractive"
        />
      </head>
      <body>
        <Suspense fallback={null}>
          <BodyPageClass />
        </Suspense>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
