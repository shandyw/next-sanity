import { isTestDocument, prelaunchEnabled } from './prelaunch';
import type { PortableTextBlock } from '@portabletext/types';
import type { ClothingCategory, DocumentContent, Named } from './types';
import type { Look } from './looks';
import { hasPlaceholderCopy } from './editorial';
import { canonicalUrl } from './seo';

export function writtenText(blocks?: PortableTextBlock[]) {
  return (blocks || [])
    .flatMap((block) => block?.children?.map((span) => span.text) || [])
    .join(' ')
    .trim();
}

export function isGuide(d: { _type: string; articleKind?: DocumentContent['articleKind'] }) {
  return (
    d._type === 'blogPost' &&
    ['fitGuide', 'styleGuide', 'methodology'].includes(d.articleKind || '')
  );
}

export function guideReady(d: {
  title?: string;
  excerpt?: string;
  body?: PortableTextBlock[];
  articleKind?: DocumentContent['articleKind'];
  methodologyConfirmed?: boolean;
}) {
  return (
    !!d.title?.trim() &&
    !!d.excerpt?.trim() &&
    !!writtenText(d.body) &&
    !hasPlaceholderCopy(d) &&
    (d.articleKind !== 'methodology' || d.methodologyConfirmed === true)
  );
}

export function publishedEditorial(d: {
  _id: string;
  slug: string;
  publishedAt?: string;
  seo?: { noindex?: boolean };
  demo?: boolean;
}) {
  return (
    !!d.slug?.trim() &&
    !/^(drafts|versions)\./.test(d._id) &&
    !d.demo &&
    (!d.seo?.noindex || (prelaunchEnabled() && isTestDocument(d))) &&
    !!d.publishedAt &&
    Date.parse(d.publishedAt) <= Date.now()
  );
}

export function publicGuide(d: DocumentContent) {
  return (
    isGuide(d) &&
    guideReady(d) &&
    publishedEditorial(d) &&
    canonicalUrl(`/blog/${encodeURIComponent(d.slug)}`, d.seo?.canonicalUrl) ===
      canonicalUrl(`/blog/${encodeURIComponent(d.slug)}`)
  );
}

export function sharedCategory(a: Named[] | null = [], b: Named[] | null = []) {
  return (a || []).some((left) =>
    (b || []).some(
      (right) =>
        !!left &&
        !!right &&
        ((!!left._id && left._id === right._id) || (!!left.slug && left.slug === right.slug)),
    ),
  );
}

export function categoryReviews(category: ClothingCategory, reviews: DocumentContent[]) {
  return reviews.filter(
    (review) =>
      review._type === 'review' &&
      publishedEditorial(review) &&
      !hasPlaceholderCopy(review) &&
      sharedCategory([category], review.categories),
  );
}

export function categoryReady(category: ClothingCategory, reviews: DocumentContent[]) {
  const landing = category.landingPage;
  return (
    landing?.enabled === true &&
    !!landing.intro?.trim() &&
    !!writtenText(landing.guidance) &&
    !/lorem\s+ipsum/i.test(`${landing.intro} ${writtenText(landing.guidance)}`) &&
    categoryReviews(category, reviews).length > 0
  );
}

export function categoryPath(category: Pick<ClothingCategory, 'slug'>) {
  return `/reviews/category/${encodeURIComponent(category.slug)}`;
}

export function categoryIndexable(category: ClothingCategory, reviews: DocumentContent[]) {
  return (
    !/^(drafts|versions)\./.test(category._id) &&
    !!category.slug &&
    categoryReady(category, reviews) &&
    !category.landingPage?.seo?.noindex &&
    canonicalUrl(categoryPath(category), category.landingPage?.seo?.canonicalUrl) ===
      canonicalUrl(categoryPath(category))
  );
}

export function guidesForReview(review: DocumentContent, guides: DocumentContent[]) {
  if (review.demo || hasPlaceholderCopy(review)) return [];
  return guides
    .filter(
      (guide) =>
        publicGuide(guide) &&
        (guide.relatedReviews?.some((r) => r.slug === review.slug) ||
          sharedCategory(guide.clothingCategories, review.categories)),
    )
    .slice(0, 3);
}

export function reviewsForGuide(guide: DocumentContent, reviews: DocumentContent[]) {
  const selected = new Set(guide.relatedReviews?.map((r) => r.slug));
  return reviews
    .filter(
      (review) =>
        publishedEditorial(review) &&
        !hasPlaceholderCopy(review) &&
        (selected.has(review.slug) || sharedCategory(guide.clothingCategories, review.categories)),
    )
    .slice(0, 3);
}

export function categoryLooks(category: ClothingCategory, looks: Look[]) {
  return looks
    .filter(
      (look) =>
        publishedEditorial(look) &&
        look.items?.some((item) => item.find?.category?.slug === category.slug),
    )
    .slice(0, 3);
}

export function guideLabel(d: Pick<DocumentContent, 'articleKind'>) {
  return {
    fitGuide: 'Fit guide',
    styleGuide: 'Style guide',
    methodology: 'How I review',
    story: 'Fashion story',
  }[d.articleKind || 'story'];
}
