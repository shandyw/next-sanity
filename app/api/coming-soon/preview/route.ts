import { cookies, draftMode } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import {
  authConfigured,
  comingSoonEnabled,
  cookieOptions,
  PREVIEW_COOKIE,
  previewPurpose,
  PRIVATE_HEADERS,
  safeReturnTo,
  signSession,
} from '@/lib/coming-soon';

export async function GET(request: NextRequest) {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get('returnTo'));
  if (!comingSoonEnabled())
    return NextResponse.redirect(new URL(returnTo, request.url), { headers: PRIVATE_HEADERS });
  const bypass = (await cookies()).get('__prerender_bypass')?.value;
  if (authConfigured() && bypass && (await draftMode()).isEnabled) {
    const response = NextResponse.redirect(new URL(returnTo, request.url), {
      headers: PRIVATE_HEADERS,
    });
    const secure = process.env.NODE_ENV === 'production';
    response.cookies.set(PREVIEW_COOKIE, signSession(previewPurpose(bypass)), {
      ...cookieOptions(),
      sameSite: secure ? 'none' : 'lax',
      partitioned:
        secure &&
        request.headers.get('sec-fetch-dest') === 'iframe' &&
        request.headers.get('sec-fetch-site') === 'cross-site',
    });
    return response;
  }
  const url = new URL('/coming-soon', request.url);
  url.searchParams.set('returnTo', returnTo);
  return NextResponse.redirect(url, { headers: PRIVATE_HEADERS });
}
