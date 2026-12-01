import { isTestDocument } from './prelaunch';
import type { DocumentContent } from './types';

/** Preserve human titles; a Find is a fallback identity, never a fit conclusion. */
export function editorialTitle(d: DocumentContent) {
  if (d.title?.trim()) return d.title.trim();
  const product = d.primaryFind?.editorialTitle?.trim() || d.primaryFind?.title?.trim();
  return product && d._type === 'review'
    ? `${product} Review`
    : d._type === 'review'
      ? 'Fashion review'
      : 'Fashion story';
}

export function editorialDescription(d: DocumentContent) {
  return (
    d.excerpt?.trim() ||
    d.description?.trim() ||
    d.finalVerdict?.trim() ||
    `Read ${editorialTitle(d)} on CurvyGirlReviews.${d.sizeWorn ? ` Size noted: ${d.sizeWorn}.` : ''}`
  );
}

/** Do not promote the known placeholder reviews as useful original coverage. */
export function hasPlaceholderCopy(
  d: Pick<DocumentContent, 'body' | 'reviewSections' | 'excerpt' | 'description' | 'finalVerdict'>,
) {
  const blocks = [
    ...(d.body || []),
    ...Object.values(d.reviewSections || {}).flatMap((s) => s?.copy || []),
  ];
  const text = [
    d.excerpt,
    d.description,
    d.finalVerdict,
    ...blocks.flatMap((block) => (block?.children || []).map((child) => child?.text)),
  ].join(' ');
  return /lorem\s+ipsum/i.test(text);
}

/** Reviews belong to this site's sole reviewer; demo copy is never attributed to her. */
export function editorialAuthor(d: DocumentContent): { name: string; url?: string } | undefined {
  if (isTestDocument(d)) return { name: 'Pre-launch test fixture' };
  if (d.demo || hasPlaceholderCopy(d)) return;
  if (d._type === 'review') return { name: 'Shandy', url: '/about' };
  const name = d.author?.name?.trim();
  return name ? { name, ...(name === 'Shandy' ? { url: '/about' } : {}) } : undefined;
}

export function reviewSizeLabel(
  d: Pick<DocumentContent, 'experienceStatus' | 'personallyTried' | 'demo'>,
) {
  if (d.demo) return 'Sample size';
  if (d.experienceStatus === 'mannequin') return 'Size shown';
  return d.experienceStatus === 'tested' || (!d.experienceStatus && d.personallyTried === true)
    ? 'Size worn'
    : 'Size noted';
}

export function reviewVideoLabel(
  d: Pick<DocumentContent, 'experienceStatus' | 'personallyTried' | 'demo'>,
) {
  if (d.demo) return 'Watch the sample video';
  if (d.experienceStatus === 'mannequin') return 'Watch the mannequin demonstration';
  return d.experienceStatus === 'tested' || (!d.experienceStatus && d.personallyTried === true)
    ? 'Watch me try it on'
    : 'Watch the review video';
}
