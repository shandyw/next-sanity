import { test, expect } from '@playwright/test';

test('the confirmed layout-test review is clearly labelled in server-rendered HTML', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 900 },
  });
  const page = await context.newPage();
  const response = await page.goto(
    new URL('/reviews/test-review', baseURL || 'http://localhost:3000').href,
  );
  test.skip(response?.status() === 404, 'The owner has removed or renamed the test record.');
  expect(response?.status()).toBe(200);
  const copy = await page.locator('main').innerText();
  test.skip(!/lorem\s+ipsum/i.test(copy), 'The owner has replaced the placeholder copy.');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.review-story__sample')).toContainText('Layout preview');
  await expect(page.locator('.review-story__header-meta a[href="/about"]')).toHaveCount(0);
  await expect(page.locator('.review-story__final-cta a')).toHaveCount(0);
  const schema = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent || '{}')));
  expect(schema.filter((node) => ['Article', 'Review', 'Product'].includes(node['@type']))).toEqual(
    [],
  );
  await context.close();
});
