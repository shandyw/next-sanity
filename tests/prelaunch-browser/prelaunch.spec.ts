import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createClient } from '@sanity/client';
import { SESSION_COOKIE, signSession } from '../../lib/coming-soon';

test.beforeEach(async ({ context, baseURL }) => {
  if (process.env.COMING_SOON_ENABLED !== 'true')
    throw new Error('Prelaunch browser checks require the password gate.');
  await context.addCookies([
    { name: SESSION_COOKIE, value: signSession(), url: baseURL!, httpOnly: true, sameSite: 'Lax' },
  ]);
});

test('anonymous routes remain protected and authenticated static pages remain accessible', async ({
  request,
  context,
}) => {
  for (const path of ['/', '/reviews', '/reviews/category/jeans', '/blog', '/shop', '/wishlist']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    expect(response.headers()['location']).toContain('/coming-soon');
    expect(response.headers()['cache-control']).toContain('no-store');
  }
  for (const path of [
    '/about',
    '/support',
    '/privacy',
    '/disclosures',
    '/shop/closet',
    '/wishlist',
    '/my-faves',
    '/thank-you',
    '/shop/finds',
    '/my-wishlist',
  ]) {
    const response = await context.request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toContain('id="main"');
  }
});

test('all current clothing category pages and seeded detail routes render behind the gate', async ({
  context,
}) => {
  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
    apiVersion: '2026-09-01',
    useCdn: false,
  });
  const categories = await client.fetch<string[]>(
    '*[_type=="clothingCategory" && !(_id in path("drafts.**"))].slug.current',
  );
  expect(categories.length).toBeGreaterThanOrEqual(26);
  for (const slug of categories) {
    const response = await context.request.get(`/reviews/category/${slug}`);
    expect(response.status(), slug).toBe(200);
    expect(await response.text()).toContain('reviews and fit notes');
  }
  for (const path of [
    '/reviews/cgr-test-review-jeans-1',
    '/reviews/cgr-test-review-jeans-2',
    '/looks/cgr-test-look-1',
    '/looks/cgr-test-look-2',
    '/blog/cgr-test-guide-1',
  ]) {
    const response = await context.request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toContain('[TEST]');
  }
});

test('homepage navigation, review categories, Looks carousel and restored request section are visible', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page
      .getByRole('navigation', { name: 'Primary', exact: true })
      .getByRole('link', { name: 'Style Guides' }),
  ).toBeVisible();
  await expect(page.locator('.home-categories')).toBeVisible();
  await expect(page.locator('.home-look-carousel__slide')).toHaveCount(14);
  const next = page.getByRole('button', { name: 'Next Look', exact: true });
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.getByRole('button', { name: 'Previous Look', exact: true })).toBeEnabled();
  await expect(page.locator('.request-cta')).toBeVisible();
  await expect(page.locator('.review-checklist')).toBeVisible();
});

test('review and guide archives paginate, category filters work and empty search remains available', async ({
  page,
}) => {
  for (const path of ['/reviews', '/blog']) {
    await page.goto(path);
    const pagination = page.getByRole('navigation', { name: 'Result pages' });
    await expect(pagination).toBeVisible();
    await pagination.getByRole('link', { name: '2', exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
  }
  await page.goto('/reviews?category=jeans');
  await expect(page.locator('main')).toContainText('[TEST]');
  await expect(page.getByRole('navigation', { name: 'Result pages' })).toHaveCount(0);
  await page.goto('/reviews?q=prelaunch-no-matching-record-xyz');
  await expect(page.locator('.reviews-empty')).toBeVisible();
});

test('test review exposes fit checks, video, related content and truthful authorship without outbound shopping', async ({
  page,
}) => {
  await page.goto('/reviews/cgr-test-review-jeans-2');
  await expect(page.locator('h1')).toContainText('[TEST]');
  await expect(page.locator('main')).toContainText('Pre-launch test fixture');
  await expect(page.locator('.fit-check')).toBeVisible();
  await page.getByRole('button', { name: 'Watch the review video', exact: true }).click();
  await expect(page.locator('video')).toBeVisible();
  await expect(page.locator('video track')).toHaveAttribute(
    'src',
    '/captions/prelaunch-illustration.vtt',
  );
  await page.getByRole('button', { name: 'Close video', exact: true }).click();
  await expect(page.locator('main a[data-amazon-product]')).toHaveCount(0);
  await expect(page.locator('main a[href="/looks/cgr-test-look-6"]').first()).toBeVisible();
  await expect(
    page.locator('main a[href="/reviews/cgr-test-review-jeans-1"]').first(),
  ).toBeVisible();
});

test('seeded Looks can be saved and revisited without a purchase link', async ({ page }) => {
  await page.goto('/looks/cgr-test-look-2');
  const save = page.getByRole('button', {
    name: 'Save item: [TEST] weekendCasual outfit 2',
    exact: true,
  });
  await expect(save).toBeEnabled();
  await save.click();
  await expect(
    page.getByRole('button', {
      name: 'Remove from saved items: [TEST] weekendCasual outfit 2',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/wishlist');
  await expect(page.locator('main')).toContainText('[TEST] weekendCasual outfit 2');
});

test('restored content retains keyboard navigation and WCAG AA at mobile and desktop widths', async ({
  page,
}) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/reviews/category/jeans');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  }
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});
