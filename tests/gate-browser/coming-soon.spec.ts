import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { SESSION_COOKIE, signSession, SESSION_SECONDS } from '../../lib/coming-soon';

const enabled = 'http://localhost:3101';
const disabled = 'http://localhost:3102';
const password = 'browser-test-password';

test('anonymous home, interior, dotted routes, RSC, public data and POST are protected', async ({
  request,
}) => {
  for (const path of ['/', '/about', '/reviews/anything.json', '/reviews?_rsc=fixture']) {
    const response = await request.get(enabled + path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers()['location']).toContain('/coming-soon?returnTo=');
    expect(response.headers()['cache-control']).toContain('no-store');
    expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
  }
  expect((await request.get(enabled + '/api/public-data')).status()).toBe(401);
  expect((await request.post(enabled + '/api/forms', { data: {} })).status()).toBe(401);
  expect((await request.get(enabled + '/img/ico.png')).status()).toBe(200);
  expect((await request.get(enabled + '/robots.txt')).headers()['cache-control']).toContain(
    'no-store',
  );
  expect(await (await request.get(enabled + '/sitemap.xml')).text()).not.toContain('<loc>');
});

test('minimal responsive gate supports keyboard, toggle, reduced motion and WCAG AA', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(enabled);
    await expect(page.getByRole('heading', { name: 'Coming Soon.' })).toBeVisible();
    await expect(page.getByText('Real curves, unfiltered reviews')).toBeVisible();
    await expect(page.locator('header, footer, nav, dialog')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
        .violations,
    ).toEqual([]);
  }
  await page.keyboard.press('Tab');
  const input = page.getByLabel('Site password', { exact: true });
  await expect(input).toBeFocused();
  await input.fill('visible-test');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Show password' })).toBeFocused();
  expect(
    await page
      .getByRole('button', { name: 'Show password' })
      .evaluate((el) => getComputedStyle(el).outlineStyle),
  ).toBe('solid');
  await page.keyboard.press('Space');
  await expect(input).toHaveAttribute('type', 'text');
  await expect(page.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Space');
  await expect(input).toHaveAttribute('type', 'password');
  const submit = page.getByRole('button', { name: 'Enter Site' });
  await submit.hover();
  expect(await submit.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

test('invalid login announces error without shifting layout; Enter logs in and preserves URL/session', async ({
  page,
  context,
}) => {
  await page.goto(enabled + '/about?source=gate%20preview');
  await page.evaluate(() => document.fonts.ready);
  const button = page.getByRole('button', { name: 'Enter Site' });
  const before = await button.boundingBox();
  await page.getByLabel('Site password', { exact: true }).fill('wrong');
  await page.keyboard.press('Enter');
  await expect(page.locator('#password-error')).toHaveAttribute('role', 'alert');
  await expect(page.locator('#password-error')).toContainText('incorrect');
  expect(await button.boundingBox()).toEqual(before);
  await expect(page.getByLabel('Site password', { exact: true })).toBeFocused();
  await page.getByLabel('Site password', { exact: true }).fill(password);
  await page.keyboard.press('Enter');
  const originalDestination = (url: URL) =>
    url.origin === enabled &&
    url.pathname === '/about' &&
    url.searchParams.get('source') === 'gate preview';
  await expect(page).toHaveURL(originalDestination);
  await expect(page.locator('header')).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(originalDestination);
  const cookie = (await context.cookies()).find((c) => c.name === SESSION_COOKIE)!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.secure).toBe(true);
  expect(cookie.sameSite).toBe('Lax');
  expect(cookie.expires).toBeGreaterThan(Date.now() / 1000 + 86000);
  expect(await page.evaluate(() => document.cookie)).not.toContain(SESSION_COOKIE);
  const response = await page.goto(enabled + '/reviews');
  expect(response?.headers()['cache-control']).toContain('no-store');
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  // Public data now reaches the original handler rather than the gate.
  expect((await context.request.post(enabled + '/api/forms', { data: {} })).status()).not.toBe(401);
});

test('login rejects cross-origin requests and sanitizes external redirect destinations', async ({
  request,
}) => {
  expect(
    (
      await request.post(enabled + '/api/coming-soon/login', {
        headers: { origin: 'https://evil.test' },
        data: { password },
      })
    ).status(),
  ).toBe(403);
  const response = await request.post(enabled + '/api/coming-soon/login', {
    headers: { origin: enabled },
    data: { password, returnTo: '//evil.test' },
  });
  expect(response.status()).toBe(200);
  expect((await response.json()).redirect).toBe('/');
  expect(response.headers()['cache-control']).toContain('no-store');
});

test('expired and forged cookies return to the gate', async ({ page, context }) => {
  process.env.COMING_SOON_PASSWORD = password;
  process.env.COMING_SOON_SESSION_SECRET = 'browser-test-key-only-32-characters-minimum';
  for (const value of ['forged', signSession('site', Date.now() - (SESSION_SECONDS + 1) * 1000)]) {
    await context.addCookies([{ name: SESSION_COOKIE, value, url: enabled }]);
    await page.goto(enabled + '/about');
    await expect(page).toHaveURL(/\/coming-soon\?/);
  }
});

test('Studio and existing auth endpoints retain their own protection; forged draft cookie fails', async ({
  request,
  context,
  page,
}) => {
  expect((await request.get(enabled + '/studio')).status()).toBe(200);
  expect((await request.get(enabled + '/api/draft/enable')).status()).toBe(503);
  expect((await request.post(enabled + '/api/studio/find-image', { data: {} })).status()).not.toBe(
    200,
  );
  expect([401, 503]).toContain((await request.get(enabled + '/api/cron/find-links')).status());
  await context.addCookies([{ name: '__prerender_bypass', value: 'forged', url: enabled }]);
  await page.goto(enabled + '/about');
  await expect(page).toHaveURL(/\/coming-soon\?/);
  expect((await context.cookies()).some((c) => c.name === 'cgr_coming_soon_preview')).toBe(false);
});

test('build-authenticated draft preview survives the gate and exit revokes preview access', async ({
  page,
  context,
}) => {
  // Use Next's build-generated credential, never an unverified preview flag.
  const manifest = JSON.parse(
    readFileSync('.next-coming-soon-enabled/prerender-manifest.json', 'utf8'),
  );
  await context.addCookies([
    {
      name: '__prerender_bypass',
      value: manifest.preview.previewModeId,
      url: enabled,
      httpOnly: true,
    },
  ]);
  await page.goto(enabled + '/about?preview=1');
  await expect(page).toHaveURL(enabled + '/about?preview=1');
  await expect(page.getByText('Draft preview')).toBeVisible();
  expect((await context.cookies()).some((c) => c.name === 'cgr_coming_soon_preview')).toBe(true);
  await page.goto(enabled + '/api/draft/disable');
  await expect(page).toHaveURL(/\/coming-soon\?/);
});

test('disabled build preserves public pages, site chrome, metadata, robots and sitemap', async ({
  page,
  request,
}) => {
  const response = await page.goto(disabled + '/about');
  expect(response?.status()).toBe(200);
  await expect(page.locator('header')).toBeVisible();
  await expect(page.locator('footer')).toBeVisible();
  expect(response?.headers()['x-robots-tag']).toBeUndefined();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  expect(await (await request.get(disabled + '/robots.txt')).text()).toContain('Sitemap:');
  expect(await (await request.get(disabled + '/sitemap.xml')).text()).toContain('<loc>');
  expect((await request.post(disabled + '/api/forms', { data: {} })).status()).not.toBe(401);
  await page.goto(disabled + '/coming-soon?returnTo=%2Fabout');
  await expect(page).toHaveURL(disabled + '/about');
});

test('repeated login attempts are rate limited with no-store and Retry-After', async ({
  request,
}) => {
  let status = 0;
  for (let i = 0; i < 6; i++) {
    const response = await request.post(enabled + '/api/coming-soon/login', {
      headers: { origin: enabled },
      data: { password: 'incorrect' },
    });
    status = response.status();
    if (status === 429) {
      expect(Number(response.headers()['retry-after'])).toBeGreaterThan(0);
      expect(response.headers()['cache-control']).toContain('no-store');
      expect((await response.json()).error).toContain('Too many attempts');
      break;
    }
  }
  expect(status).toBe(429);
});
