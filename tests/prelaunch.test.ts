import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedDocuments, seedReferenceFields, type SeedImage } from '../scripts/prelaunch-data';
import { isTestDocument, visibleForTesting } from '../lib/prelaunch';
import { findAmazonLink } from '../lib/find-amazon-link';
import { publishedEditorial, categoryReady } from '../lib/content-architecture';
import { relatedReviewsFor } from '../lib/related-content';
import { editorialAuthor } from '../lib/editorial';
import { articleStructuredData } from '../lib/structured-data';
import type { DocumentContent } from '../lib/types';

const categories = Array.from({ length: 26 }, (_, i) => ({
  _id: `real-category-${i}`,
  title: `Category ${i}`,
  slug: { current: `category-${i}` },
}));
const images: SeedImage[] = [
  {
    image: { _type: 'image', asset: { _type: 'reference', _ref: 'image-existing-100x100-jpg' } },
    sourceKind: 'licensed',
    alt: 'Existing licensed illustration',
  },
];
const docs = buildSeedDocuments(categories, images);

test('cleanup detaches all internal references while retaining genuine category and asset references', () => {
  const seededIds = new Set(docs.map((doc) => doc._id));
  const detached = docs.map((document) => {
    const fields = seedReferenceFields(document, seededIds);
    const copy = { ...document };
    for (const field of fields) delete copy[field];
    assert.equal(copy._id, document._id);
    assert.equal(copy.title, document.title);
    if (document._type === 'find') assert.deepEqual(copy.category, document.category);
    if (document.featuredImage) assert.deepEqual(copy.featuredImage, document.featuredImage);
    return copy;
  });
  for (const doc of detached) assert.deepEqual(seedReferenceFields(doc, seededIds), []);
  // Repeat cleanup after an interrupted detach phase stays safe.
  assert.ok(detached.every((d) => isTestDocument(d)));
});

test('seed is deterministic, owns only prefixed IDs and never generates singleton edits or affiliate links', () => {
  assert.deepEqual(docs, buildSeedDocuments(categories, images));
  assert.equal(docs.length, 134);
  assert.equal(new Set(docs.map((d) => d._id)).size, docs.length);
  assert.ok(docs.every(isTestDocument));
  assert.ok(
    docs.every(
      (d) =>
        ![
          'siteSettings',
          'homepage',
          'aboutPage',
          'sanity.imageAsset',
          'clothingCategory',
        ].includes(d._type),
    ),
  );
  assert.ok(docs.every((d) => !d.affiliateUrl));
  const finds = docs.filter((d) => d._type === 'find');
  assert.equal(finds.length, 52);
  assert.ok(
    finds.every((d) => d.linkStatus === 'unavailable' && d.experienceStatus === 'notTested'),
  );
  const referencedCategories = new Set(finds.map((d) => (d.category as { _ref: string })._ref));
  assert.equal(referencedCategories.size, categories.length);
});

test('all references resolve within the seed or existing categories/assets; each Look has multiple distinct Finds', () => {
  const existing = new Set([...categories.map((c) => c._id), images[0].image.asset._ref]);
  const ids = new Set(docs.map((d) => d._id));
  function check(value: unknown) {
    if (Array.isArray(value)) return value.forEach(check);
    if (!value || typeof value !== 'object') return;
    const obj = value as Record<string, unknown>;
    if (typeof obj._ref === 'string')
      assert.ok(ids.has(obj._ref) || existing.has(obj._ref), obj._ref);
    Object.values(obj).forEach(check);
  }
  docs.forEach(check);
  for (const look of docs.filter((d) => d._type === 'look')) {
    const items = look.items as { find: { _ref: string }; placementRole: string }[];
    assert.equal(items.length, 5);
    assert.equal(new Set(items.map((i) => i.find._ref)).size, 5);
    assert.ok(items.some((i) => i.placementRole === 'alternative'));
  }
});

test('review fixtures cover formats, fit rating bounds, fit states, optional media and favorites', () => {
  const reviews = docs.filter((d) => d._type === 'review');
  assert.deepEqual(new Set(reviews.map((d) => d.format)), new Set(['written', 'video', 'both']));
  assert.ok(reviews.some((d) => !d.featuredImage));
  assert.ok(reviews.every((d) => Object.keys(d.reviewSections as object).length === 4));
  assert.ok(reviews.some((d) => d.favorite));
  const fits = reviews.map(
    (d) =>
      d.fitCheck as { enabled: boolean; testedBy?: string; shandy?: { stretchRating: number } },
  );
  assert.deepEqual(
    new Set(fits.flatMap((f) => (f.shandy ? [f.shandy.stretchRating] : []))),
    new Set([1, 2, 3, 4, 5]),
  );
  assert.deepEqual(
    new Set(fits.filter((f) => f.enabled).map((f) => f.testedBy)),
    new Set(['shandy', 'shannequin', 'both']),
  );
  assert.ok(fits.some((f) => !f.enabled));
});

test('test shopping links stay disabled even if an editor changes their status or enters a valid affiliate URL', () => {
  assert.equal(
    findAmazonLink(
      {
        _id: 'cgr-test-find-example',
        title: '[TEST]',
        linkStatus: 'healthy',
        amazonUrl: 'https://www.amazon.com/dp/B012345678',
        affiliateUrl: 'https://www.amazon.com/dp/B012345678?tag=example-20',
      },
      { amazonAssociates: { active: true, tag: 'example-20' } },
    ),
    undefined,
  );
});

test('password gate exposes fixtures and related content; disabling it restores launch visibility and category readiness', () => {
  const original = process.env.COMING_SOON_ENABLED;
  const fixture: DocumentContent = {
    _id: 'cgr-test-review-one',
    _type: 'review',
    slug: 'test-one',
    title: '[TEST] One',
    publishedAt: '2026-01-01T00:00:00Z',
    seo: { noindex: true },
    categories: [{ _id: 'category', title: 'Tops' }],
  };
  const other = { ...fixture, _id: 'cgr-test-review-two', slug: 'test-two' };
  try {
    process.env.COMING_SOON_ENABLED = 'true';
    assert.equal(visibleForTesting([fixture, other]).length, 2);
    assert.equal(publishedEditorial(fixture), true);
    assert.equal(relatedReviewsFor(fixture, [fixture, other]).length, 1);
    process.env.COMING_SOON_ENABLED = 'false';
    assert.deepEqual(visibleForTesting([fixture, { _id: 'genuine' }]), [{ _id: 'genuine' }]);
    assert.equal(publishedEditorial(fixture), false);
    assert.equal(categoryReady({ _id: 'category', title: 'Tops', slug: 'tops' }, [fixture]), false);
  } finally {
    if (original === undefined) delete process.env.COMING_SOON_ENABLED;
    else process.env.COMING_SOON_ENABLED = original;
  }
});

test('test reviews never attribute invented experience to Shandy or emit Article structured data', () => {
  const fixture: DocumentContent = {
    _id: 'cgr-test-review-example',
    _type: 'review',
    slug: 'example',
    title: '[TEST] Example',
  };
  assert.deepEqual(editorialAuthor(fixture), { name: 'Pre-launch test fixture' });
  assert.equal(
    articleStructuredData(fixture, '/reviews', new URL('https://example.com')),
    undefined,
  );
});
