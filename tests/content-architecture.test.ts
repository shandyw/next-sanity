import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import {
  guideReady,
  publicGuide,
  categoryReady,
  categoryIndexable,
  categoryReviews,
  guidesForReview,
  reviewsForGuide,
  sharedCategory,
} from '../lib/content-architecture';
import { buildSitemap } from '../lib/sitemap';
import { safeInternalHref } from '../lib/urls';
import { EditorialLink } from '../components/EditorialLink';
import type { ClothingCategory, DocumentContent } from '../lib/types';

const body = [
  {
    _type: 'block',
    _key: 'body',
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: 'text', marks: [], text: 'Original editorial advice.' }],
  },
];
const category: ClothingCategory = {
  _id: 'category-jeans',
  slug: 'jeans',
  title: 'Jeans',
  landingPage: { enabled: true, intro: 'Original jeans introduction.', guidance: body },
};
const review: DocumentContent = {
  _id: 'review-one',
  _type: 'review',
  slug: 'review-one',
  title: 'An original review',
  excerpt: 'Actual observations.',
  publishedAt: '2026-01-01T00:00:00Z',
  categories: [category],
};
const guide: DocumentContent = {
  _id: 'guide-one',
  _type: 'blogPost',
  articleKind: 'fitGuide',
  slug: 'fit-guide',
  title: 'A fit guide',
  excerpt: 'Original sizing context.',
  body,
  publishedAt: '2026-01-01T00:00:00Z',
  clothingCategories: [category],
};

test('guide publication readiness requires real text and explicit methodology confirmation', () => {
  assert.equal(guideReady(guide), true);
  for (const change of [
    { body: [] },
    { excerpt: ' ' },
    { title: '' },
    { excerpt: 'Lorem ipsum dolor sit amet' },
  ])
    assert.equal(guideReady({ ...guide, ...change }), false);
  assert.equal(guideReady({ ...guide, articleKind: 'methodology' }), false);
  assert.equal(
    guideReady({ ...guide, articleKind: 'methodology', methodologyConfirmed: true }),
    true,
  );
  assert.equal(publicGuide({ ...guide, _id: 'drafts.guide-one' }), false);
  assert.equal(publicGuide({ ...guide, publishedAt: '2999-01-01T00:00:00Z' }), false);
  assert.equal(publicGuide({ ...guide, seo: { noindex: true } }), false);
});

test('categories need opt-in, original introduction/advice and a genuine published matching review', () => {
  assert.equal(categoryReady(category, [review]), true);
  for (const landingPage of [
    { ...category.landingPage, enabled: false },
    { ...category.landingPage, intro: '' },
    { ...category.landingPage, guidance: [] },
    { ...category.landingPage, intro: 'Lorem ipsum' },
  ])
    assert.equal(categoryReady({ ...category, landingPage }, [review]), false);
  assert.equal(categoryReady(category, []), false);
  for (const change of [
    { excerpt: 'Lorem ipsum' },
    { _id: 'drafts.review-one' },
    { seo: { noindex: true } },
    { publishedAt: undefined },
    { demo: true },
    { categories: [] },
  ])
    assert.equal(categoryReady(category, [{ ...review, ...change }]), false);
  assert.equal(
    categoryReviews(category, [review, { ...review, _id: 'other', categories: [] }]).length,
    1,
  );
});

test('guide relationships reuse clothing references and explicit review selections', () => {
  assert.equal(sharedCategory(null, [category]), false);
  assert.equal(sharedCategory([category], null), false);
  assert.deepEqual(
    guidesForReview(review, [guide]).map((d) => d.slug),
    ['fit-guide'],
  );
  assert.deepEqual(
    reviewsForGuide(guide, [review]).map((d) => d.slug),
    ['review-one'],
  );
  assert.deepEqual(guidesForReview(review, [{ ...guide, clothingCategories: [] }]), []);
  assert.equal(
    guidesForReview(review, [
      {
        ...guide,
        clothingCategories: [],
        relatedReviews: [{ title: review.title, slug: review.slug }],
      },
    ]).length,
    1,
  );
  assert.deepEqual(guidesForReview({ ...review, excerpt: 'Lorem ipsum' }, [guide]), []);
});

test('sitemap and category discovery reject unready, noindex and canonicalized content', () => {
  const changes: Record<string, string> = {
    NODE_ENV: 'production',
    SITE_URL: 'https://example.test',
    VERCEL_ENV: 'production',
    SEO_NOINDEX: 'false',
  };
  const previous = Object.fromEntries(Object.keys(changes).map((key) => [key, process.env[key]]));
  try {
    Object.assign(process.env, changes);
    const urls = buildSitemap(
      [review, guide, { ...guide, _id: 'unconfirmed', slug: 'method', articleKind: 'methodology' }],
      false,
      [category],
      [review],
    ).map((entry) => entry.url);
    assert.ok(urls.includes('https://example.test/blog/fit-guide'));
    assert.ok(urls.includes('https://example.test/reviews/category/jeans'));
    assert.ok(!urls.includes('https://example.test/blog/method'));
    assert.equal(categoryIndexable({ ...category, _id: 'drafts.category' }, [review]), false);
    assert.equal(
      categoryIndexable(
        { ...category, landingPage: { ...category.landingPage, seo: { noindex: true } } },
        [review],
      ),
      false,
    );
    assert.equal(
      categoryIndexable(
        {
          ...category,
          landingPage: {
            ...category.landingPage,
            seo: { canonicalUrl: 'https://original.test/jeans' },
          },
        },
        [review],
      ),
      false,
    );
    assert.ok(
      !buildSitemap([review], false, [category], []).some((entry) =>
        entry.url.includes('/category/'),
      ),
    );
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('editorial links preserve safe local navigation without turning it into an affiliate link', () => {
  for (const value of [
    '//evil.test/path',
    '/\\evil.test',
    '/path\nother',
    'javascript:alert(1)',
    'relative-path',
  ])
    assert.equal(safeInternalHref(value), undefined, value);
  assert.equal(safeInternalHref('/reviews?category=jeans'), '/reviews?category=jeans');
  const html = renderToStaticMarkup(
    EditorialLink({
      href: '/blog/fit-guide',
      affiliate: true,
      sourceId: 'guide',
      placement: 'guide',
      children: 'Sizing advice',
    }),
  );
  assert.match(html, /href="\/blog\/fit-guide"/);
  assert.doesNotMatch(html, /sponsored|data-amazon|paid link/);
});

test('actual content reader hides incomplete published guides while allowing authenticated draft preview', async () => {
  const result = await build({
    stdin: {
      contents:
        "export {getDocument} from './lib/content'; export {getDocumentMetadata} from './lib/metadata';",
      loader: 'ts',
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    plugins: [
      {
        name: 'read-only-content-fixtures',
        setup(builder) {
          builder.onResolve({ filter: /^(server-only|next\/headers|\.\/sanity)$/ }, (args) => ({
            path: args.path,
            namespace: 'fixtures',
          }));
          builder.onLoad({ filter: /.*/, namespace: 'fixtures' }, (args) => ({
            loader: 'js',
            contents:
              args.path === 'server-only'
                ? ''
                : args.path === 'next/headers'
                  ? 'export const draftMode=async()=>({isEnabled:globalThis.__guidePreview===true});'
                  : 'export const configured=true;export const fetchContent=async(query)=>query.includes("siteSettings")?{}:globalThis.__guideDocuments;',
          }));
        },
      },
    ],
  });
  const fixtureModule = {
    exports: {} as {
      getDocument: (type: string, slug: string) => Promise<DocumentContent | undefined>;
      getDocumentMetadata: (
        d: DocumentContent,
        path: string,
      ) => Promise<{ robots: { index: boolean } }>;
    },
  };
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(
    require,
    fixtureModule,
    fixtureModule.exports,
  );
  const state = globalThis as unknown as {
    __guidePreview?: boolean;
    __guideDocuments?: DocumentContent[];
  };
  try {
    state.__guideDocuments = [{ ...guide, articleKind: 'methodology' }];
    state.__guidePreview = false;
    assert.equal(await fixtureModule.exports.getDocument('blogPost', guide.slug), undefined);
    state.__guidePreview = true;
    assert.ok(await fixtureModule.exports.getDocument('blogPost', guide.slug));
    assert.equal(
      (
        await fixtureModule.exports.getDocumentMetadata(
          state.__guideDocuments[0],
          '/blog/fit-guide',
        )
      ).robots.index,
      false,
    );
    state.__guidePreview = false;
    state.__guideDocuments = [guide];
    assert.ok(await fixtureModule.exports.getDocument('blogPost', guide.slug));
  } finally {
    delete state.__guidePreview;
    delete state.__guideDocuments;
  }
});
