import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

const indexable = process.env.SEO_EXPECT_INDEXABLE === 'true';
const botHeaders = { 'User-Agent': 'Twitterbot' };

test('public routes have unique titles/descriptions, canonical URLs and environment robots', async ({
  page,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of ['/', '/reviews', '/blog', '/shop', '/about', '/shop/closet', '/support']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    expect(
      new URL((await page.locator('link[rel="canonical"]').getAttribute('href'))!).pathname,
    ).toBe(path);
    const title = await page.title();
    const description = (await page.locator('meta[name="description"]').getAttribute('content'))!;
    expect(title.length).toBeGreaterThan(5);
    expect(description.length).toBeGreaterThan(20);
    expect(titles.has(title)).toBe(false);
    expect(descriptions.has(description)).toBe(false);
    titles.add(title);
    descriptions.add(description);
    if (!indexable) {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      expect(response?.headers()['x-robots-tag']).toContain('noindex');
    }
  }
});

test('filter/search URLs stay noindex and campaign parameters keep the clean canonical', async ({
  page,
}) => {
  for (const path of ['/reviews?q=dress', '/reviews?category=tops', '/shop?occasion=vacation']) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute('href'))!);
    expect(canonical.search).toBe('');
  }
  await page.goto('/reviews?utm_source=seo-test');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    indexable ? /^index, follow$/ : /noindex/,
  );
  const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute('href'))!);
  expect(canonical.pathname).toBe('/reviews');
  expect(canonical.search).toBe('');
});

test('invalid pagination normalizes by redirect and missing documents return actual 404', async ({
  request,
}) => {
  for (const page of ['1', '0', 'NaN', '999999']) {
    const response = await request.get(`/reviews?page=${page}`, {
      maxRedirects: 0,
      headers: botHeaders,
    });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toMatch(/^\/reviews(?:\?page=\d+)?$/);
    expect(response.headers().location).not.toContain(page === '999999' ? '999999' : 'NaN');
  }
  const missing = await request.get('/reviews/seo-verification-nonexistent', {
    headers: botHeaders,
  });
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain('noindex');
});

test('sitemap contains only accessible canonical indexable pages and utility pages stay excluded', async ({
  request,
}) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(new Set(urls).size).toBe(urls.length);
  if (!indexable) {
    expect(urls).toEqual([]);
    return;
  }
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    expect(url).not.toMatch(/wishlist|thank-you|studio|\/api\/|[?]/);
    const path = new URL(url).pathname;
    const page = await request.get(path, { headers: botHeaders, maxRedirects: 0 });
    expect(page.status(), path).toBe(200);
    expect(page.headers()['x-robots-tag'] || '', path).not.toContain('noindex');
    const html = await page.text();
    expect(html, path).not.toMatch(/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/);
    const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/);
    expect(canonical, path).not.toBeNull();
    expect(new URL(canonical![1]).href, path).toBe(new URL(url).href);
  }
});

test('Look sharing images agree across social formats and JSON-LD parses safely', async ({
  page,
}) => {
  await page.goto('/shop');
  const link = page.locator('.look-card h2 a').first();
  test.skip(!(await link.count()), 'No published Look available.');
  await link.click();
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', image!);
  const data = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent || '{}')));
  expect(data.filter((value) => value['@type'] === 'BreadcrumbList')).toHaveLength(1);
  if (indexable) {
    const graph = data.filter((value) => value['@graph']);
    expect(graph).toHaveLength(1);
    expect(graph[0]['@graph'].map((node: { '@type': string }) => node['@type'])).toEqual([
      'Organization',
      'WebSite',
    ]);
  }
});

test('authorized local draft preview keeps noindex at leaf pages and cannot change the published sitemap', async ({
  browser,
  request,
  baseURL,
}) => {
  test.skip(
    !baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname),
    'Draft cookie testing is local only.',
  );
  const availability = await request.get('/api/draft/enable');
  test.skip(availability.status() === 503, 'No server-side draft read token configured.');
  expect(availability.status()).toBe(401);
  const distDir = process.env.PLAYWRIGHT_DIST_DIR || '.next';
  const manifestPath =
    process.env.SEO_TEST_BUILD === 'true'
      ? `${distDir}/prerender-manifest.json`
      : `${distDir}/dev/prerender-manifest.json`;
  test.skip(!existsSync(manifestPath), 'No matching local server manifest.');
  // Local build-generated cookie only; never publish its value in test output.
  const { preview } = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const context = await browser.newContext();
  await context.addCookies([
    { name: '__prerender_bypass', value: preview.previewModeId, url: baseURL! },
  ]);
  const page = await context.newPage();
  for (const path of ['/', '/about', '/reviews', '/shop']) {
    await page.goto(path);
    await expect(page.locator('.preview-notice')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
  }
  const publicSitemap = await request.get('/sitemap.xml');
  const previewSitemap = await context.request.get('/sitemap.xml');
  expect(await previewSitemap.text()).toBe(await publicSitemap.text());
  await context.close();
});
