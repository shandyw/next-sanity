import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { proxy } from '../proxy';
import {
  LoginLimiter,
  RATE_WINDOW_MS,
  safeReturnTo,
  signSession,
  validSession,
  passwordMatches,
  previewPurpose,
  SESSION_COOKIE,
  PREVIEW_COOKIE,
  cookieOptions,
} from '../lib/coming-soon';

beforeEach(() => {
  process.env.COMING_SOON_ENABLED = 'true';
  process.env.COMING_SOON_PASSWORD = 'unit-test-password';
  process.env.COMING_SOON_SESSION_SECRET = 'unit-test-signing-key-32-characters-minimum';
});

test('password verification fails closed and compares exact values', () => {
  assert.ok(passwordMatches('unit-test-password'));
  assert.equal(passwordMatches('UNIT-test-password'), false);
  delete process.env.COMING_SOON_PASSWORD;
  assert.equal(passwordMatches(''), false);
  assert.equal(validSession('anything'), false);
});

test('signed sessions reject tampering, expiration, wrong purpose and rotated credentials', () => {
  const now = 1_000_000;
  const token = signSession('site', now);
  assert.ok(validSession(token, 'site', now));
  assert.equal(validSession(token, 'site', now + 86_400_000), false);
  assert.equal(validSession(token + 'x', 'site', now), false);
  assert.equal(validSession(token + '.extra', 'site', now), false);
  assert.equal(validSession(token, 'preview', now), false);
  assert.equal(validSession(token, 'site', now - 1), false);
  process.env.COMING_SOON_PASSWORD = 'rotated';
  assert.equal(validSession(token, 'site', now), false);
  process.env.COMING_SOON_SESSION_SECRET = 'short';
  assert.equal(validSession(token, 'site', now), false);
});

test('internal destinations reject external URLs, encoded tricks and redirect loops', () => {
  assert.equal(safeReturnTo('/reviews?q=jeans&page=2'), '/reviews?q=jeans&page=2');
  assert.equal(safeReturnTo('/reviews?q=stretch%20jeans'), '/reviews?q=stretch%20jeans');
  for (const value of [
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/%2fevil.test',
    '/%5cevil.test',
    '/%0d%0aLocation:evil',
    '/coming-soon?returnTo=/',
    '/api/coming-soon/login',
    '/x/../coming-soon',
    '/%63oming-soon',
    '/%',
  ]) {
    assert.equal(safeReturnTo(value), '/', value);
  }
});

test('rate limit allows five attempts, returns retry seconds and resets after fifteen minutes', () => {
  const limiter = new LoginLimiter();
  for (let i = 0; i < 5; i++) assert.equal(limiter.consume('ip', 1000), 0);
  assert.equal(limiter.consume('ip', 1000), 900);
  assert.equal(limiter.consume('other', 1000), 0);
  assert.equal(limiter.consume('ip', 1000 + RATE_WINDOW_MS), 0);
});

test('proxy gates routes including dotted slugs, APIs, HEAD, and forged sessions', () => {
  for (const path of ['/', '/about', '/reviews/a.json', '/unknown', '/shop?x=1']) {
    const response = proxy(new NextRequest(`https://site.test${path}`));
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get('location')!).pathname, '/coming-soon');
    assert.match(response.headers.get('cache-control')!, /no-store/);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  }
  assert.equal(
    proxy(new NextRequest('https://site.test/api/forms', { method: 'POST' })).status,
    401,
  );
  assert.equal(proxy(new NextRequest('https://site.test/api/public.json')).status, 401);
  assert.equal(proxy(new NextRequest('https://site.test/about', { method: 'HEAD' })).status, 307);
  assert.equal(
    proxy(
      new NextRequest('https://site.test/about', { headers: { cookie: `${SESSION_COOKIE}=fake` } }),
    ).status,
    307,
  );
});

test('proxy permits signed sessions and only bound preview sessions', () => {
  const req = (cookie: string) =>
    new NextRequest('https://site.test/about', { headers: { cookie } });
  assert.equal(
    proxy(req(`${SESSION_COOKIE}=${signSession()}`)).headers.get('x-middleware-next'),
    '1',
  );
  const preview = signSession(previewPurpose('valid-next-cookie'));
  assert.equal(
    proxy(req(`__prerender_bypass=valid-next-cookie; ${PREVIEW_COOKIE}=${preview}`)).headers.get(
      'x-middleware-next',
    ),
    '1',
  );
  assert.equal(proxy(req(`${PREVIEW_COOKIE}=${preview}`)).status, 307);
  assert.equal(
    new URL(
      proxy(req(`__prerender_bypass=forged; ${PREVIEW_COOKIE}=${preview}`)).headers.get(
        'location',
      )!,
    ).pathname,
    '/api/coming-soon/preview',
  );
});

test('exact authenticated exceptions and disabled mode preserve routing', () => {
  for (const path of [
    '/studio',
    '/studio/desk',
    '/api/draft/enable',
    '/api/draft/disable',
    '/api/studio/find-image',
    '/api/cron/find-links',
  ]) {
    assert.equal(
      proxy(new NextRequest(`https://site.test${path}`)).headers.get('x-middleware-next'),
      '1',
    );
  }
  assert.equal(proxy(new NextRequest('https://site.test/api/studio/unknown')).status, 401);
  process.env.COMING_SOON_ENABLED = 'false';
  const response = proxy(new NextRequest('https://site.test/about'));
  assert.equal(response.headers.get('x-middleware-next'), '1');
  assert.equal(response.headers.get('cache-control'), null);
  assert.equal(response.headers.get('x-robots-tag'), null);
  assert.ok(cookieOptions().httpOnly);
  assert.equal(cookieOptions().sameSite, 'lax');
});
