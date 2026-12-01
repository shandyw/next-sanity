import { NextRequest, NextResponse } from 'next/server';
import {
  comingSoonEnabled,
  PRIVATE_HEADERS,
  SESSION_COOKIE,
  PREVIEW_COOKIE,
  validSession,
  previewPurpose,
} from './lib/coming-soon';

export function proxy(request: NextRequest) {
  if (!comingSoonEnabled()) return NextResponse.next();
  const path = request.nextUrl.pathname;
  const finish = (response: NextResponse) => {
    for (const [key, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(key, value);
    return response;
  };
  if (path === '/robots.txt')
    return finish(
      new NextResponse('User-agent: *\nAllow: /\nDisallow: /api/\n', {
        headers: { 'Content-Type': 'text/plain' },
      }),
    );
  if (path === '/sitemap.xml')
    return finish(
      new NextResponse(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"/>',
        { headers: { 'Content-Type': 'application/xml' } },
      ),
    );

  // Exact, audited exceptions. Studio APIs and cron retain their own authorization.
  if (
    path === '/coming-soon' ||
    path === '/api/coming-soon/login' ||
    path === '/api/coming-soon/preview' ||
    path === '/api/draft/enable' ||
    path === '/api/draft/disable' ||
    path === '/api/studio/find-image' ||
    path === '/api/cron/find-links' ||
    path === '/studio' ||
    path.startsWith('/studio/')
  )
    return finish(NextResponse.next());

  const bypass = request.cookies.get('__prerender_bypass')?.value;
  if (
    validSession(request.cookies.get(SESSION_COOKIE)?.value) ||
    (bypass && validSession(request.cookies.get(PREVIEW_COOKIE)?.value, previewPurpose(bypass)))
  ) {
    return finish(NextResponse.next());
  }
  const returnTo = path + request.nextUrl.search;
  // draftMode() in the Route Handler validates Next's cookie, never its mere presence.
  if (bypass && request.method === 'GET') {
    const url = new URL('/api/coming-soon/preview', request.url);
    url.searchParams.set('returnTo', returnTo);
    return finish(NextResponse.redirect(url));
  }
  if (path.startsWith('/api/') || !['GET', 'HEAD'].includes(request.method)) {
    return finish(NextResponse.json({ error: 'Site password required.' }, { status: 401 }));
  }
  const url = new URL('/coming-soon', request.url);
  url.searchParams.set('returnTo', returnTo);
  return finish(NextResponse.redirect(url));
}

// Exclude known asset directories only: a dot in a public route is not a bypass.
export const config = {
  matcher: [
    '/((?!_next/static/|_next/image|_next/webpack-hmr|img/|fonts/|videos/|favicon.ico$).*)',
  ],
};
