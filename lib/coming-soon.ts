import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// Server imports only. Never import this module into a Client Component.
export const SESSION_COOKIE = 'cgr_coming_soon';
export const PREVIEW_COOKIE = 'cgr_coming_soon_preview';
export const SESSION_SECONDS = 60 * 60 * 24;
export const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function comingSoonEnabled() {
  return process.env.COMING_SOON_ENABLED === 'true';
}

function sessionKey() {
  const secret = process.env.COMING_SOON_SESSION_SECRET;
  const password = process.env.COMING_SOON_PASSWORD;
  if (!secret || secret.length < 32 || !password) return;
  // Rotating either secret or password revokes existing sessions.
  return createHmac('sha256', secret).update(password).digest();
}

export function authConfigured() {
  return !!sessionKey();
}

export function passwordMatches(input: string) {
  const expected = process.env.COMING_SOON_PASSWORD;
  if (!expected || !authConfigured()) return false;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(input), hash(expected));
}

export function signSession(purpose = 'site', now = Date.now()) {
  const key = sessionKey();
  if (!key) throw new Error('Coming Soon authentication is not configured.');
  const payload = Buffer.from(
    JSON.stringify({ purpose, exp: now + SESSION_SECONDS * 1000 }),
  ).toString('base64url');
  return `${payload}.${createHmac('sha256', key).update(payload).digest('base64url')}`;
}

export function validSession(token: string | undefined, purpose = 'site', now = Date.now()) {
  const key = sessionKey();
  if (!key || !token || token.length > 2048) return false;
  try {
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra !== undefined) return false;
    const expected = createHmac('sha256', key).update(payload).digest('base64url');
    const received = Buffer.from(signature);
    if (received.length !== expected.length || !timingSafeEqual(received, Buffer.from(expected)))
      return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return (
      data.purpose === purpose &&
      Number.isSafeInteger(data.exp) &&
      data.exp > now &&
      data.exp <= now + SESSION_SECONDS * 1000
    );
  } catch {
    return false;
  }
}

export function previewPurpose(cookie: string) {
  return `preview:${createHash('sha256').update(cookie).digest('hex')}`;
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_SECONDS,
  };
}

/** Accept only relative site destinations; reject normalized/encoded redirect tricks. */
export function safeReturnTo(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length > 2048 ||
    !value.startsWith('/') ||
    /[\\\x00-\x20\x7f]/.test(value)
  )
    return '/';
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.startsWith('//') || /[\\\x00-\x1f\x7f]/.test(decoded)) return '/';
    const url = new URL(value, 'https://gate.invalid');
    const path = decodeURIComponent(url.pathname);
    if (
      url.origin !== 'https://gate.invalid' ||
      /^\/(coming-soon|api\/coming-soon)(\/|$)/i.test(path)
    )
      return '/';
    return url.pathname + url.search;
  } catch {
    return '/';
  }
}

export const RATE_WINDOW_MS = 15 * 60_000;
export const RATE_ATTEMPTS = 5;

/** Bounded, per-instance limiter; use a Vercel Firewall rule for distributed enforcement. */
export class LoginLimiter {
  private buckets = new Map<string, { count: number; reset: number }>();
  consume(key: string, now = Date.now()) {
    for (const [id, bucket] of this.buckets) if (bucket.reset <= now) this.buckets.delete(id);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      // Fail closed under cardinality pressure rather than evicting active limits.
      if (this.buckets.size >= 10_000) return Math.ceil(RATE_WINDOW_MS / 1000);
      bucket = { count: 0, reset: now + RATE_WINDOW_MS };
      this.buckets.set(key, bucket);
    }
    if (bucket.count >= RATE_ATTEMPTS) return Math.ceil((bucket.reset - now) / 1000);
    bucket.count++;
    return 0;
  }
}
