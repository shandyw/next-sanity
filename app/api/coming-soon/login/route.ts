import { NextRequest, NextResponse } from 'next/server';
import {
  authConfigured,
  comingSoonEnabled,
  cookieOptions,
  LoginLimiter,
  passwordMatches,
  PRIVATE_HEADERS,
  safeReturnTo,
  SESSION_COOKIE,
  signSession,
} from '@/lib/coming-soon';

const limiter = new LoginLimiter();
const fail = (error: string, status: number, extra = {}) =>
  NextResponse.json({ error }, { status, headers: { ...PRIVATE_HEADERS, ...extra } });

export async function POST(request: NextRequest) {
  if (!comingSoonEnabled()) return fail('Coming Soon is disabled.', 404);
  if (request.headers.get('origin') !== request.nextUrl.origin)
    return fail('Please submit from this site.', 403);
  if (!authConfigured()) return fail('Site access is temporarily unavailable.', 503);
  // Vercel overwrites this header. Outside Vercel use a single shared bucket,
  // rather than trusting arbitrary client-supplied forwarding headers.
  const identity =
    process.env.VERCEL === '1'
      ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
      : 'local';
  const retry = limiter.consume(identity);
  if (retry)
    return fail('Too many attempts. Please try again in 15 minutes.', 429, {
      'Retry-After': String(retry),
    });
  if (Number(request.headers.get('content-length') || 0) > 4096)
    return fail('Request too large.', 413);
  let body;
  try {
    // Bound streamed bodies too; Content-Length alone is client-controlled.
    const reader = request.body?.getReader();
    if (!reader) return fail('Enter your password.', 400);
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 4096) {
        await reader.cancel();
        return fail('Request too large.', 413);
      }
      chunks.push(value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return fail('Please enter your password again.', 400);
  }
  if (typeof body?.password !== 'string' || !passwordMatches(body.password))
    return fail('That password is incorrect. Please try again.', 401);
  const response = NextResponse.json(
    { redirect: safeReturnTo(body.returnTo) },
    { headers: PRIVATE_HEADERS },
  );
  response.cookies.set(SESSION_COOKIE, signSession(), cookieOptions());
  return response;
}
