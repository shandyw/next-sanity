import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  pageMetadata,
  documentMetadata,
  indexingAllowed,
  validCanonicalOverride,
} from '../lib/seo';
import { archiveSeo, archivePageRedirect } from '../lib/archive-seo';
import { buildSitemap, sitemapEligible, type SitemapDocument } from '../lib/sitemap';
import {
  articleStructuredData,
  breadcrumbStructuredData,
  siteStructuredData,
  serializeJsonLd,
} from '../lib/structured-data';
import type { DocumentContent } from '../lib/types';

function environment(overrides: Record<string, string | undefined>, run: () => void) {
  const values = {
    NODE_ENV: 'production',
    SITE_URL: 'https://example.test',
    VERCEL_ENV: 'production',
    SEO_NOINDEX: 'false',
    ...overrides,
  };
  const before = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    run();
  } finally {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
const review: DocumentContent = {
  _id: 'review-one',
  _type: 'review',
  slug: 'one',
  title: 'An actual editorial title',
  excerpt: 'The actual introduction.',
  publishedAt: '2026-01-01T12:00:00Z',
};

test('indexability combines environment, site, draft and document restrictions', () => {
  environment({}, () => {
    assert.equal(indexingAllowed(), true);
    assert.deepEqual(pageMetadata('Title', 'Copy', '/reviews').robots, {
      index: true,
      follow: true,
    });
    assert.deepEqual(pageMetadata('Title', 'Copy', '/reviews', false, { preview: true }).robots, {
      index: false,
      follow: false,
    });
    for (const context of [{ seo: { noindex: true } }, { defaults: { noindex: true } }]) {
      assert.deepEqual(pageMetadata('Title', 'Copy', '/reviews', false, context).robots, {
        index: false,
        follow: true,
      });
    }
  });
  for (const vars of [
    { VERCEL_ENV: 'preview' },
    { VERCEL_ENV: 'development' },
    { NODE_ENV: 'development' },
    { SEO_NOINDEX: 'true' },
    { SITE_URL: '' },
    { SITE_URL: 'http://example.test' },
  ])
    environment(vars, () => {
      assert.equal(indexingAllowed(), false);
      assert.deepEqual(pageMetadata('Title', 'Copy', '/reviews').robots, {
        index: false,
        follow: true,
      });
      assert.deepEqual(buildSitemap([]), []);
    });
  environment({ VERCEL_ENV: undefined }, () => assert.equal(indexingAllowed(), true));
});

test('leaf noindex survives the installed Next.js metadata merge', () => {
  const result = spawnSync(
    process.execPath,
    [
      '--conditions=react-server',
      '--import',
      'tsx',
      '-e',
      `
    const {accumulateMetadata}=require('next/dist/lib/metadata/resolve-metadata');
    const {pageMetadata}=require('./lib/seo.ts');
    (async()=>{
      const leaf=pageMetadata('Review','Copy','/reviews/one',false,{preview:true});
      const result=await accumulateMetadata('/reviews/one',[
        [{metadataBase:new URL('https://example.test')},null],
        [{robots:{index:false,follow:false}},null],[leaf,null]
      ],Promise.resolve('/reviews/one'),{trailingSlash:false,isStaticMetadataRouteFile:false});
      if(result.robots?.basic!=='noindex, nofollow')process.exit(1);
    })().catch(()=>process.exit(2));
  `,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
});

test('Vercel preview builds add an HTTP noindex header without blocking robots access', () => {
  const result = spawnSync(
    process.execPath,
    [
      '--import',
      'tsx',
      '-e',
      `
    const config=require('./next.config.ts').default;
    config.headers().then(rules=>{
      const global=rules.find(rule=>rule.source==='/:path*');
      if(!global?.headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex')))process.exit(1);
      const studio=rules.find(rule=>rule.source==='/studio/:path*');
      if(!studio?.headers.some(h=>h.value==='noindex, nofollow'))process.exit(2);
    }).catch(()=>process.exit(3));
  `,
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        SITE_URL: 'https://example.test',
        VERCEL_ENV: 'preview',
        SEO_NOINDEX: 'false',
      },
    },
  );
  assert.equal(result.status, 0, result.stderr);
});

test('canonical exceptions reject unsafe or parameterized URLs and preserve legitimate cross-domain copies', () => {
  for (const value of [
    '/reviews/one',
    'http://example.test/one',
    'https://user:pass@example.test/one',
    'https://example.test/one?q=x',
    'https://example.test/one#part',
    'javascript:alert(1)',
  ]) {
    assert.equal(validCanonicalOverride(value), undefined, value);
  }
  environment({}, () => {
    assert.deepEqual(pageMetadata('Title', 'Copy', '/reviews/one').alternates, {
      canonical: 'https://example.test/reviews/one',
    });
    const copy = pageMetadata('Title', 'Copy', '/reviews/one', false, {
      seo: { canonicalUrl: 'https://original.test/story' },
    });
    assert.deepEqual(copy.alternates, { canonical: 'https://original.test/story' });
    assert.equal((copy.openGraph as { url: string }).url, 'https://original.test/story');
  });
});

test('editorial and global image fallbacks stay aligned in OG and Twitter metadata', () => {
  environment({}, () => {
    const image = { asset: { url: 'https://images.test/photo.jpg' }, alt: 'Actual photo' };
    const defaults = { socialImage: image, title: 'Default title', description: 'Default copy' };
    const metadata = documentMetadata(
      { ...review, seo: { title: 'Custom title', description: 'Custom copy' } },
      '/reviews/one',
      { defaults },
    );
    assert.equal(metadata.title, 'Custom title');
    assert.equal(metadata.description, 'Custom copy');
    assert.deepEqual((metadata.openGraph as { images: unknown }).images, [
      { url: image.asset.url, alt: image.alt },
    ]);
    assert.deepEqual((metadata.twitter as { images: unknown }).images, [image.asset.url]);
    assert.equal((metadata.openGraph as { description: string }).description, metadata.description);
    assert.equal(pageMetadata('', '', '/', false, { defaults }).title, 'Default title');
    const fallback = documentMetadata(review, '/reviews/one');
    assert.equal((fallback.openGraph as { description: string }).description, review.excerpt);
    assert.deepEqual((fallback.twitter as { images: unknown }).images, ['/img/curvy.png']);
  });
});

test('sitemap excludes drafts, future dates, demos, noindex and canonical duplicates for all content types', () => {
  environment({}, () => {
    const base: SitemapDocument = { ...review };
    const valid = [
      base,
      { ...base, _id: 'look-one', _type: 'look' as const, slug: 'outfit' },
      { ...base, _id: 'post-one', _type: 'blogPost' as const, slug: 'guide' },
    ];
    const invalid = [
      { ...base, _id: 'drafts.review-one' },
      { ...base, _id: 'versions.release.review-one' },
      { ...base, slug: '' },
      { ...base, publishedAt: undefined },
      { ...base, publishedAt: 'not-a-date' },
      { ...base, publishedAt: '2999-01-01T00:00:00Z' },
      { ...base, demo: true },
      { ...base, seo: { noindex: true } },
      { ...base, seo: { canonicalUrl: 'https://original.test/article' } },
      { ...base, seo: { canonicalUrl: 'https://example.test/reviews/another' } },
    ];
    invalid.forEach((d) => assert.equal(sitemapEligible(d), false, JSON.stringify(d)));
    const urls = buildSitemap([...valid, ...invalid, ...valid]).map((entry) => entry.url);
    for (const path of ['/reviews/one', '/looks/outfit', '/blog/guide', '/blog'])
      assert.equal(urls.filter((url) => url === `https://example.test${path}`).length, 1);
    assert.equal(
      urls.some((url) => /wishlist|thank-you|studio|my-faves/.test(url)),
      false,
    );
    assert.deepEqual(buildSitemap(valid, true), []);
    assert.equal(
      sitemapEligible({ ...base, seo: { canonicalUrl: 'https://example.test/reviews/one' } }),
      true,
    );
  });
});

test('sitemap regenerates from current slugs and excludes empty editorial collections', () => {
  environment({}, () => {
    const before = buildSitemap([{ ...review, _type: 'look', slug: 'old-look' }]);
    const after = buildSitemap([{ ...review, _type: 'look', slug: 'new-look' }]);
    assert.ok(before.some((entry) => entry.url.endsWith('/looks/old-look')));
    assert.ok(after.some((entry) => entry.url.endsWith('/looks/new-look')));
    assert.ok(!after.some((entry) => entry.url.endsWith('/looks/old-look')));
    assert.ok(!after.some((entry) => entry.url.endsWith('/blog')));
    assert.ok(
      buildSitemap([{ ...review, favorite: true }]).some((entry) =>
        entry.url.endsWith('/my-faves'),
      ),
    );
  });
});

test('pagination is self-canonical while search and filters remain noindex', () => {
  assert.deepEqual(archiveSeo('/reviews', { page: '2' }, 2), {
    path: '/reviews?page=2',
    noindex: false,
  });
  assert.equal(archiveSeo('/reviews', { utm_source: 'mail', gclid: 'example' }, 1).noindex, false);
  assert.equal(archiveSeo('/reviews', { category: 'dresses', page: '2' }, 2).noindex, true);
  assert.equal(archiveSeo('/reviews', { q: 'fit' }, 1).noindex, true);
  assert.equal(archiveSeo('/blog', {}, 1, true).noindex, true);
  assert.equal(
    archivePageRedirect('/reviews', { page: '999', category: 'tops' }, 3),
    '/reviews?category=tops&page=3',
  );
  for (const page of ['0', 'NaN', '1', '-2', ['1', '2']])
    assert.equal(archivePageRedirect('/reviews', { page }, 1), '/reviews');
  assert.equal(archivePageRedirect('/reviews', { page: '02' }, 2), '/reviews?page=2');
  assert.equal(archivePageRedirect('/reviews', { page: '2' }, 2), undefined);
});

test('structured data joins stable site entities and visible editorial facts without fabricated ratings', () => {
  const root = new URL('https://example.test');
  const graph = siteStructuredData(root);
  assert.equal(graph['@graph'][1].publisher['@id'], graph['@graph'][0]['@id']);
  const article = articleStructuredData(review, '/reviews', root)!;
  assert.equal(article.publisher['@id'], graph['@graph'][0]['@id']);
  assert.equal(article.mainEntityOfPage, 'https://example.test/reviews/one');
  assert.deepEqual(article.author, {
    '@type': 'Person',
    name: 'Shandy',
    url: 'https://example.test/about',
  });
  assert.equal(article['@type'], 'Article');
  assert.ok(!/rating|offers|price|availability/.test(JSON.stringify(article)));
  assert.equal(articleStructuredData({ ...review, demo: true }, '/reviews', root), undefined);
  const encoded = serializeJsonLd({ headline: '</script><script>alert(1)</script>' });
  assert.ok(!encoded.includes('<'));
  assert.equal(JSON.parse(encoded).headline, '</script><script>alert(1)</script>');
  const trail = breadcrumbStructuredData(
    [
      { label: 'Home', href: '/' },
      { label: 'Reviews', href: '/reviews' },
      { label: review.title, href: '/reviews/one' },
    ],
    root,
  );
  assert.deepEqual(
    trail.itemListElement.map((item) => [item.position, item.name, item.item]),
    [
      [1, 'Home', 'https://example.test/'],
      [2, 'Reviews', 'https://example.test/reviews'],
      [3, review.title, 'https://example.test/reviews/one'],
    ],
  );
});
