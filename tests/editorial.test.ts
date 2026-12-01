import test from 'node:test';
import assert from 'node:assert/strict';
import {
  editorialAuthor,
  editorialTitle,
  editorialDescription,
  reviewSizeLabel,
  reviewVideoLabel,
} from '../lib/editorial';
import {
  relatedReviewsFor,
  looksForReview,
  reviewsForLook,
  hasPlaceholderCopy,
} from '../lib/related-content';
import type { DocumentContent } from '../lib/types';
import type { Look } from '../lib/looks';

const review: DocumentContent = {
  _id: 'original',
  _type: 'review',
  slug: 'original',
  title: 'My original title',
  publishedAt: '2026-01-01T00:00:00Z',
  excerpt: 'Original observations about the garment.',
  categories: [{ _id: 'category-one', title: 'Jeans', slug: 'jeans' }],
  primaryFind: {
    _id: 'find-one',
    title: 'Long listing name',
    editorialTitle: 'Short product name',
  },
};
const candidate = (id: string, extra: Partial<DocumentContent> = {}): DocumentContent => ({
  ...review,
  _id: id,
  slug: id,
  primaryFind: undefined,
  categories: undefined,
  ...extra,
});
const look: Look = {
  _id: 'look-one',
  slug: 'outfit',
  title: 'An outfit',
  publishedAt: '2026-01-01T00:00:00Z',
  items: [{ _key: 'item', find: { _id: 'find-one', title: 'The same Find' } }],
};

test('editorial titles preserve the review instead of replacing it with a linked listing name', () => {
  assert.equal(editorialTitle(review), 'My original title');
  assert.equal(editorialTitle({ ...review, title: ' ' }), 'Short product name Review');
  assert.equal(editorialTitle({ ...review, title: '', primaryFind: undefined }), 'Fashion review');
  assert.equal(
    editorialDescription({ ...review, excerpt: '', finalVerdict: 'A real verdict' }),
    'A real verdict',
  );
  assert.doesNotMatch(
    editorialDescription({ ...review, excerpt: '', finalVerdict: undefined }),
    /true to size|runs small|personally tested/i,
  );
});

test('visible author and schema attribution identify the owner without attributing demo reviews to her', () => {
  assert.deepEqual(editorialAuthor(review), { name: 'Shandy', url: '/about' });
  assert.equal(editorialAuthor({ ...review, demo: true }), undefined);
  assert.equal(editorialAuthor({ ...review, excerpt: 'Lorem ipsum dolor sit amet' }), undefined);
  assert.equal(editorialAuthor({ ...review, _type: 'blogPost' }), undefined);
  assert.deepEqual(
    editorialAuthor({ ...review, _type: 'blogPost', author: { name: 'Guest writer' } }),
    { name: 'Guest writer' },
  );
});

test('size and video wording distinguishes mannequin, personally tested and unspecified experience', () => {
  assert.equal(reviewSizeLabel({ experienceStatus: 'mannequin' }), 'Size shown');
  assert.equal(
    reviewVideoLabel({ experienceStatus: 'mannequin' }),
    'Watch the mannequin demonstration',
  );
  assert.equal(reviewSizeLabel({ experienceStatus: 'tested' }), 'Size worn');
  assert.equal(reviewVideoLabel({ experienceStatus: 'tested' }), 'Watch me try it on');
  for (const context of [{}, { experienceStatus: 'curated' as const }]) {
    assert.equal(reviewSizeLabel(context), 'Size noted');
    assert.equal(reviewVideoLabel(context), 'Watch the review video');
  }
  assert.equal(
    reviewVideoLabel({ experienceStatus: 'curated', personallyTried: true }),
    'Watch the review video',
  );
  assert.equal(
    reviewSizeLabel({ experienceStatus: 'curated', personallyTried: true }),
    'Size noted',
  );
  assert.equal(
    reviewVideoLabel({ demo: true, experienceStatus: 'tested' }),
    'Watch the sample video',
  );
  assert.equal(reviewSizeLabel({ demo: true, experienceStatus: 'tested' }), 'Sample size');
});

test('related reviews rank editor choices, exact Find and category matches without title matching', () => {
  const selected = candidate('editor-pick');
  const sameFind = candidate('same-find', { primaryFind: review.primaryFind });
  const category = candidate('category-match', { categories: review.categories });
  const unrelated = candidate('unrelated', { title: review.title });
  assert.deepEqual(
    relatedReviewsFor(
      { ...review, relatedReviews: [{ slug: selected.slug, title: selected.title }] },
      [unrelated, category, sameFind, selected, sameFind, review],
    ).map((r) => r._id),
    ['editor-pick', 'same-find', 'category-match'],
  );
  assert.equal(relatedReviewsFor(review, [unrelated]).length, 0);
});

test('recommendations omit drafts, future publications, noindex, duplicates and placeholder copy', () => {
  const invalid = [
    candidate('drafts.hidden'),
    candidate('versions.release.hidden'),
    candidate('future', { publishedAt: '2999-01-01T00:00:00Z' }),
    candidate('undated', { publishedAt: undefined }),
    candidate('excluded', { seo: { noindex: true } }),
    candidate('demo', { demo: true }),
    candidate('lorem', { excerpt: 'Lorem ipsum dolor sit amet' }),
  ].map((r) => ({ ...r, primaryFind: review.primaryFind }));
  assert.deepEqual(relatedReviewsFor(review, invalid), []);
  assert.deepEqual(reviewsForLook(look, invalid), []);
  const placeholder = { ...review, excerpt: 'Lorem ipsum dolor sit amet' };
  assert.equal(hasPlaceholderCopy(placeholder), true);
  assert.deepEqual(looksForReview(placeholder, [look]), []);
  assert.deepEqual(
    relatedReviewsFor(placeholder, [candidate('real', { primaryFind: review.primaryFind })]),
    [],
  );
});

test('review-to-Look links and Look-to-review links require the same actual Find reference', () => {
  const unrelated = {
    ...look,
    _id: 'other',
    slug: 'other',
    items: [{ _key: 'other', find: { _id: 'different-find', title: 'The same Find' } }],
  };
  assert.deepEqual(
    looksForReview(review, [look, look, unrelated]).map((l) => l.slug),
    ['outfit'],
  );
  assert.deepEqual(
    reviewsForLook(look, [review, review, candidate('unrelated')]).map((r) => r.slug),
    ['original'],
  );
  assert.deepEqual(looksForReview({ ...review, primaryFind: undefined }, [look]), []);
  assert.deepEqual(looksForReview(review, [{ ...look, _id: 'drafts.look-one' }]), []);
});
