import type { MetadataRoute } from 'next';
import { siteUrl, indexingAllowed } from '@/lib/seo';
export default function robots(): MetadataRoute.Robots {
  const root = siteUrl();
  return {
    // Studio's noindex header/meta must be crawlable; authentication protects edits.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/'] },
    // Noindex pages must remain crawlable so robots directives can be read.
    ...(root && indexingAllowed() ? { sitemap: new URL('/sitemap.xml', root).href } : {}),
  };
}
