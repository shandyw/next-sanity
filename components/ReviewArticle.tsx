import { articleStructuredData } from '@/lib/structured-data';
import { JsonLd } from './JsonLd';
import { acknowledgment } from '@/lib/acknowledgment';
import { EditorialLink } from './EditorialLink';
import { AffiliateDisclosure } from './AffiliateDisclosure';
import { associatesActive, experienceStatus, experienceLabel, type Experience } from '@/lib/amazon';
import Link from 'next/link';
import { stegaClean } from 'next-sanity';
import { PortableText } from '@portabletext/react';
import type { PortableTextBlock } from '@portabletext/types';
import type { ContentPhoto, DocumentContent, Settings } from '@/lib/types';
import { getContent, getDocuments, getSettings } from '@/lib/content';
import { reviewPhotos, reviewSections } from '@/lib/review-layout';
import { safeVideoUrl } from '@/lib/urls';
import { siteUrl } from '@/lib/seo';
import { ContentImage } from './ContentImage';
import { ReviewMedia } from './ReviewMedia';
import { Video } from './Video';
import { ArrowIcon } from './ArrowIcon';
import { CardGrid } from './CardGrid';
import { findAmazonLink } from '@/lib/looks';
import { findAsin } from '@/lib/finds';
import { ShannequinFitCheck } from './ShannequinFitCheck';
import { WishlistButton } from './WishlistButton';
import { acquisitionDisclosure } from '@/lib/review-transparency';
import { reviewAmazonCta } from '@/lib/review-cta';
import {
  editorialAuthor,
  editorialTitle,
  reviewSizeLabel,
  reviewVideoLabel,
  hasPlaceholderCopy,
} from '@/lib/editorial';
import { relatedReviewsFor, looksForReview } from '@/lib/related-content';
import { getLooks } from '@/lib/looks';
import { guidesForReview } from '@/lib/content-architecture';
import { GuideLinks } from './GuideLinks';

function Copy({
  value,
  settings,
  sourceId,
  experience,
}: {
  value?: PortableTextBlock[];
  settings: Settings;
  sourceId: string;
  experience: Experience;
}) {
  return value?.length ? (
    <PortableText
      value={value}
      components={{
        types: {
          image: ({ value: image }: { value: ContentPhoto }) => (
            <ContentImage image={image} width={760} height={570} />
          ),
        },
        marks: {
          link: ({ value, children }) => (
            <EditorialLink
              href={value?.href}
              affiliate={value?.affiliate === true}
              affiliateHref={value?.affiliateUrl}
              shortVerified={value?.shortLinkVerified === true}
              settings={settings}
              sourceId={sourceId}
              placement="review"
              experience={experience}
            >
              {children}
            </EditorialLink>
          ),
        },
      }}
    />
  ) : null;
}
export async function ReviewArticle({
  document: d,
  returnTo,
}: {
  document: DocumentContent;
  returnTo: string;
}) {
  const layoutPreview = !!d.demo || hasPlaceholderCopy(d);
  const presentation = layoutPreview ? { ...d, demo: true } : d;
  const [aboutPage, settings, reviews, looks, posts] = await Promise.all([
    getContent('aboutPage'),
    getSettings(),
    layoutPreview ? Promise.resolve([]) : getDocuments('review'),
    !layoutPreview && d.primaryFind ? getLooks() : Promise.resolve([]),
    layoutPreview ? Promise.resolve([]) : getDocuments('blogPost'),
  ]);
  void returnTo;
  const related = relatedReviewsFor(d, reviews);
  const relatedLooks = looksForReview(d, looks);
  const author = editorialAuthor(d);
  const photos = reviewPhotos(d);
  const photoItems = photos.map((photo, index) => ({
    label: photo.caption || (index === 0 ? 'Full look' : `Detail ${index}`),
    content: (
      <ContentImage
        image={photo}
        width={800}
        height={1000}
        sizes="(max-width: 767px) 90vw, 50vw"
        priority={index === 0}
      />
    ),
    thumbnail: (
      <ContentImage image={photo} width={240} height={300} sizes="(max-width: 767px) 28vw, 16vw" />
    ),
  }));
  const video = safeVideoUrl(stegaClean(d.videoUrl));
  const media = photoItems;
  if (!media.length && !video)
    media.push({
      label: 'Review photograph awaiting publication',
      content: <ContentImage width={800} height={1000} />,
      thumbnail: <span />,
    });
  const title = stegaClean(editorialTitle(d));
  const accent = stegaClean(d.titleAccent || '');
  const accentValid = !!accent && title.endsWith(accent);
  const sections = reviewSections.filter(({ key }) => d.reviewSections?.[key]?.copy?.length);
  const firstImpression = sections.find(({ key }) => key === 'firstImpression');
  const remainingSections = sections.filter(({ key }) => key !== 'firstImpression');
  const primaryFind = d.primaryFind;
  const findLink =
    !layoutPreview && primaryFind ? findAmazonLink(primaryFind, settings) : undefined;
  const shopLabel = reviewAmazonCta(primaryFind?.category || d.categories?.[0]);
  const acquisition = layoutPreview ? undefined : acquisitionDisclosure(d);
  const finalVerdict = d.finalVerdict?.trim() ? (
    <div className="review-story__final-verdict">
      <p>The verdict:</p>
      <p>{d.finalVerdict}</p>
    </div>
  ) : null;
  const shoppingCta = (
    <>
      {primaryFind && findLink && (
        <div className="review-story__final-cta">
          <a
            className="btn btn-accent"
            href={findLink.href}
            target="_blank"
            data-amazon-product={findAsin(primaryFind) || primaryFind._id}
            data-placement="review"
            data-experience={experienceStatus(d)}
            rel={findLink.affiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
            aria-label={`${shopLabel} (opens in a new tab)`}
          >
            {shopLabel}
          </a>
          {findLink.affiliate && <AffiliateDisclosure active={associatesActive(settings)} />}
        </div>
      )}
    </>
  );
  const root = siteUrl();
  const structured = root ? articleStructuredData(d, '/reviews', root) : undefined;
  return (
    <main id="main" className="review-story">
      <article className="container">
        <header className="review-story__header">
          <div className="review-story__headline-row">
            <h1>
              {accentValid ? (
                <>
                  {title.slice(0, title.length - accent.length)}
                  <span className="review-story__accent">{accent}</span>
                </>
              ) : (
                title
              )}
            </h1>
            <div className="review-story__header-meta">
              {author && (
                <div>
                  Written by{' '}
                  {author.url ? <Link href={author.url}>{author.name}</Link> : author.name}
                </div>
              )}
              {d.publishedAt && (
                <time dateTime={stegaClean(d.publishedAt)}>
                  {new Date(stegaClean(d.publishedAt)).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </time>
              )}
            </div>
          </div>
          {acknowledgment(d) && <p className="review-story__acknowledgment">{acknowledgment(d)}</p>}
          {layoutPreview && (
            <p className="review-story__sample">
              Layout preview — placeholder or illustrative copy, not a completed product review.
            </p>
          )}
        </header>
        <div className="review-story__columns">
          <ReviewMedia
            key={`${d._id}-${d.format || 'written'}`}
            items={media}
            videoLabel={reviewVideoLabel(presentation)}
            video={
              video ? (
                <Video
                  url={video}
                  title={`${reviewVideoLabel(presentation)}: ${title}`}
                  captions={d.videoCaptionsUrl}
                  transcript={d.transcript}
                />
              ) : undefined
            }
          />
          <div className="review-story__hero-copy">
            <div className="review-story__hero-tags">
              {d.categories?.length ? (
                <p className="review-story__category">
                  {d.categories.map((category, index) => (
                    <span key={category._id}>
                      {index > 0 && ' · '}
                      {category.slug ? (
                        <Link
                          href={`/reviews?category=${encodeURIComponent(category.slug)}`}
                          aria-label={`Browse ${category.title} reviews`}
                        >
                          {category.title}
                        </Link>
                      ) : (
                        category.title
                      )}
                    </span>
                  ))}
                </p>
              ) : null}
              {d.sizeWorn && (
                <p className="review-story__size">
                  {reviewSizeLabel(presentation)}: {d.sizeWorn}
                </p>
              )}
            </div>
            {finalVerdict}
            {d.excerpt && <p className="review-story__intro">{d.excerpt}</p>}
            {acquisition && (
              <p className="review-story__acquisition">
                <span aria-hidden="true">✓ </span>
                {acquisition}
              </p>
            )}
            {shoppingCta}
            {!layoutPreview && primaryFind && !primaryFind._id.startsWith('drafts.') && (
              <div className="review-story__save-product">
                <WishlistButton
                  id={primaryFind._id}
                  title={primaryFind.editorialTitle?.trim() || primaryFind.title}
                  kind="find"
                  showLabel
                />
              </div>
            )}
            {!layoutPreview && d.experienceStatus && experienceStatus(d) !== 'tested' && (
              <p className="body-sm review-story__experience">
                {experienceLabel(d)}
                {experienceStatus(d) === 'mannequin'
                  ? '. Demonstrated on Shannequin; this does not establish human comfort, movement, wash performance or durability.'
                  : ''}
              </p>
            )}
            {!findLink?.affiliate && <AffiliateDisclosure active={associatesActive(settings)} />}
            {firstImpression && (
              <section
                className="review-story__first-impression review-story__section"
                aria-labelledby="review-firstImpression"
              >
                <h2 id="review-firstImpression">
                  {d.reviewSections?.firstImpression?.heading || firstImpression.heading}
                </h2>
                <div className="review-story__copy">
                  <Copy
                    settings={settings}
                    sourceId={d._id}
                    experience={experienceStatus(d)}
                    value={d.reviewSections?.firstImpression?.copy}
                  />
                </div>
              </section>
            )}
            {!sections.length && (
              <section
                className="review-story__first-impression review-story__section review-story__legacy"
                aria-labelledby="review-legacy"
              >
                <h2 id="review-legacy">The review</h2>
                <Copy
                  settings={settings}
                  sourceId={d._id}
                  experience={experienceStatus(d)}
                  value={d.body}
                />
              </section>
            )}
          </div>
        </div>
      </article>
      {!layoutPreview && <ShannequinFitCheck value={d.fitCheck} sizeWorn={d.sizeWorn} />}
      {sections.length > 0 && (remainingSections.length > 0 || d.body?.length) && (
        <div className="container review-story__lower">
          {remainingSections.length > 0 && (
            <div className="review-story__sections">
              {remainingSections.map(({ key, heading }, index) => (
                <section
                  className="review-story__section"
                  aria-labelledby={`review-${key}`}
                  key={key}
                >
                  <p className="review-story__number" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                    <span />
                  </p>
                  <h2 id={`review-${key}`}>{d.reviewSections?.[key]?.heading || heading}</h2>
                  <div className="review-story__copy">
                    <Copy
                      settings={settings}
                      sourceId={d._id}
                      experience={experienceStatus(d)}
                      value={d.reviewSections?.[key]?.copy}
                    />
                  </div>
                </section>
              ))}
            </div>
          )}
          {d.body?.length && (
            <div className="review-story__additional">
              <Copy
                settings={settings}
                sourceId={d._id}
                experience={experienceStatus(d)}
                value={d.body}
              />
            </div>
          )}
        </div>
      )}
      {d.shannequinQuote?.trim() && (
        <section className="review-shannequin" aria-labelledby="review-shannequin-title">
          <div className="container nopad review-shannequin__inner">
            <div className="review-shannequin__media">
              <div className="review-shannequin__backing" aria-hidden="true" />
              {aboutPage.shannequinImage?.asset?._ref ? (
                <ContentImage
                  image={aboutPage.shannequinImage}
                  preserveFullImage
                  width={600}
                  height={900}
                  sizes="(max-width: 767px) 75vw, 35vw"
                />
              ) : (
                <div
                  className="review-shannequin__placeholder"
                  role="img"
                  aria-label="Shared Shannequin photograph awaiting publication"
                >
                  Shannequin’s photograph is coming soon.
                </div>
              )}
            </div>
            <div className="review-shannequin__copy">
              <h2 id="review-shannequin-title">Shannequin Says…</h2>
              <blockquote>
                <p>{d.shannequinQuote}</p>
                <footer>Shannequin · Size 18</footer>
              </blockquote>
              <Link href="/about#shannequin" className="text-link">
                <span>Meet Shannequin</span>
                <ArrowIcon />
              </Link>
            </div>
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="review-story__related">
          <div className="container">
            <h2>Related reviews</h2>
            <CardGrid items={related} homepage />
          </div>
        </section>
      )}
      <JsonLd data={structured} />
      <div className="container">
        <GuideLinks guides={guidesForReview(d, posts)} />
      </div>
      {relatedLooks.length > 0 && (
        <section className="review-story__related">
          <div className="container">
            <h2>Looks featuring this Find</h2>
            <p>
              Editorial outfit inspiration; a Look does not mean every piece has been personally
              tested.
            </p>
            <ul>
              {relatedLooks.map((look) => (
                <li key={look._id}>
                  <Link className="text-link" href={`/looks/${encodeURIComponent(look.slug)}`}>
                    {look.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
