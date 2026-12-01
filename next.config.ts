import type { NextConfig } from 'next';
import { indexingAllowed } from './lib/seo';
const config: NextConfig = {
  // Isolate the enabled/disabled Playwright servers from each other and local dev.
  distDir: process.env.PLAYWRIGHT_DIST_DIR || '.next',
  typescript: {
    tsconfigPath: process.env.PLAYWRIGHT_DIST_DIR ? 'tsconfig.playwright.json' : 'tsconfig.json',
  },
  devIndicators: false,
  // Ship page styles with HTML so first paint does not wait for a CSS request.
  experimental: { inlineCss: true },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
  outputFileTracingIncludes: { '/*': ['./public/img/hero/**/*'] },
  async redirects() {
    return [{ source: '/:path*/index.html', destination: '/:path*', permanent: true }];
  },
  async headers() {
    return [
      ...(!indexingAllowed()
        ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] }]
        : []),
      { source: '/studio/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default config;
