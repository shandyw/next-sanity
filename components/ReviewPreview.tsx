import type { DocumentContent } from '@/lib/types';
import { ImageCarousel } from './ImageCarousel';
import { ContentImage } from './ContentImage';
import { ArrowIcon } from './ArrowIcon';
import { editorialTitle, reviewSizeLabel, hasPlaceholderCopy } from '@/lib/editorial';

export function ReviewPreview({
  item,
  heading = 'h2',
  base = '/reviews',
  returnTo,
  truncateBlurb = false,
}: {
  item: DocumentContent;
  heading?: 'h2' | 'h3';
  base?: string;
  returnTo?: string;
  truncateBlurb?: boolean;
}) {
  const Heading = heading;
  const title = editorialTitle(item);
  const layoutPreview = !!item.demo || hasPlaceholderCopy(item);
  const href = `${base}/${encodeURIComponent(item.slug)}${returnTo ? '?from=' + encodeURIComponent(returnTo) : ''}`;
  const words = item.excerpt?.trim().split(/\s+/) || [];
  const blurb =
    truncateBlurb && words.length > 15 ? `${words.slice(0, 15).join(' ')}…` : item.excerpt;
  return (
    <article className="review-card__body review-preview">
      {layoutPreview && <p className="body-sm">Layout preview — not a completed review</p>}
      <ImageCarousel
        title={title}
        href={href}
        images={(item.photos?.length ? item.photos : [item.featuredImage]).map((image, index) => (
          <ContentImage key={index} image={image} width={600} height={750} />
        ))}
      />
      {item.brand?.title?.trim() && <p className="review-card__eyebrow">{item.brand.title}</p>}
      <Heading className="review-card__title headline-md">
        <a className="review-card__title-link" href={href}>
          <span className="review-preview__title-backing">{title}</span>
        </a>
      </Heading>
      {blurb && <p className="review-card__blurb">{blurb}</p>}
      {item.sizeWorn && (
        <p className="review-card__meta">
          {reviewSizeLabel(layoutPreview ? { ...item, demo: true } : item)}: {item.sizeWorn}
        </p>
      )}
      <a
        className="text-link text-link--editorial"
        href={href}
        aria-label={`${base === '/blog' ? 'Read the post' : 'Read the review'}: ${title}`}
      >
        <span>{base === '/blog' ? 'Read the post' : 'Read the review'}</span> <ArrowIcon />
      </a>
    </article>
  );
}
