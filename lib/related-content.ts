import { isTestDocument, prelaunchEnabled } from './prelaunch';
import { hasPlaceholderCopy } from './editorial';
export { hasPlaceholderCopy } from './editorial';
import type { DocumentContent } from './types';
import type { Look } from './looks';

function publicEditorial(d: {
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

function reviewCandidate(d: DocumentContent) {
  return publicEditorial(d) && !hasPlaceholderCopy(d);
}
const identity = (id?: string) => id?.replace(/^drafts\./, '');

export function relatedReviewsFor(
  review: DocumentContent,
  candidates: DocumentContent[],
  limit = 3,
) {
  if (review.demo || hasPlaceholderCopy(review)) return [];
  const chosen = new Set(review.relatedReviews?.map((r) => r.slug));
  const categories = new Set(review.categories?.flatMap((c) => [c._id, c.slug].filter(Boolean)));
  const findId = identity(review.primaryFind?._id);
  const seen = new Set<string>();
  return candidates
    .flatMap((candidate, index) => {
      if (
        !reviewCandidate(candidate) ||
        identity(candidate._id) === identity(review._id) ||
        candidate.slug === review.slug ||
        seen.has(candidate.slug)
      )
        return [];
      seen.add(candidate.slug);
      const score = chosen.has(candidate.slug)
        ? 100
        : findId && findId === identity(candidate.primaryFind?._id)
          ? 20
          : candidate.categories?.some(
                (c) => categories.has(c._id) || (!!c.slug && categories.has(c.slug)),
              )
            ? 5
            : 0;
      return score ? [{ candidate, score, index }] : [];
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.candidate);
}

export function looksForReview(review: DocumentContent, looks: Look[], limit = 3) {
  if (review.demo || hasPlaceholderCopy(review) || !review.primaryFind?._id) return [];
  const seen = new Set<string>();
  return looks
    .filter((look) => {
      if (
        !publicEditorial(look) ||
        seen.has(look.slug) ||
        !look.items?.some((item) => identity(item.find?._id) === identity(review.primaryFind?._id))
      )
        return false;
      seen.add(look.slug);
      return true;
    })
    .slice(0, limit);
}

export function reviewsForLook(look: Look, reviews: DocumentContent[], limit = 3) {
  const finds = new Set(look.items?.map((item) => identity(item.find?._id)).filter(Boolean));
  const seen = new Set<string>();
  return reviews
    .filter((review) => {
      if (
        !reviewCandidate(review) ||
        !review.primaryFind?._id ||
        seen.has(review.slug) ||
        !finds.has(identity(review.primaryFind._id))
      )
        return false;
      seen.add(review.slug);
      return true;
    })
    .slice(0, limit);
}
