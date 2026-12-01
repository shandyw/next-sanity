import { articleStructuredData, breadcrumbStructuredData } from '@/lib/structured-data';
import { JsonLd } from './JsonLd';
import { editorialTitle, editorialAuthor } from '@/lib/editorial';
import { AffiliateDisclosure } from './AffiliateDisclosure';
import { associatesActive, experienceStatus } from '@/lib/amazon';
import { ReviewArticle } from './ReviewArticle';
import type { DocumentContent } from '@/lib/types';
import { ContentImage } from './ContentImage';
import { PhotoGallery } from './PhotoGallery';
import { EditorialHero } from './EditorialHero';
import { Video } from './Video';
import { CardGrid } from './CardGrid';
import { getDocuments, getSettings, getCategoryLinks, getPublicGuides } from '@/lib/content';
import { RichTextContent } from './RichTextContent';
import { GuideLinks } from './GuideLinks';
import {
  isGuide,
  guideReady,
  guideLabel,
  reviewsForGuide,
  categoryPath,
  sharedCategory,
} from '@/lib/content-architecture';
import Link from 'next/link';
import { siteUrl } from '@/lib/seo';
export async function Article({
  document: d,
  returnTo,
  base,
}: {
  document: DocumentContent;
  returnTo: string;
  base: string;
}) {
  if (d._type === 'review') return <ReviewArticle document={d} returnTo={returnTo} />;
  const title = editorialTitle(d);
  const author = editorialAuthor(d);
  const [settings, reviews, categories, guides] = await Promise.all([
    getSettings(),
    getDocuments('review'),
    d.clothingCategories?.length ? getCategoryLinks() : Promise.resolve([]),
    getPublicGuides(),
  ]);
  const related = reviewsForGuide(d, reviews);
  const categoryLinks = categories.filter((c) => sharedCategory(d.clothingCategories, [c]));
  const relatedGuides = guides
    .filter(
      (guide) =>
        guide.slug !== d.slug && sharedCategory(guide.clothingCategories, d.clothingCategories),
    )
    .slice(0, 3);
  const photos = (d.photos?.length ? d.photos : [d.featuredImage]).filter(
    (photo) => !!photo?.asset?._ref || !!photo?.demoSrc,
  );
  const root = siteUrl();
  const structured = root ? articleStructuredData(d, base, root) : undefined;
  return (
    <main id="main" className="container">
      <nav className="review-detail__breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a> /{' '}
        <a href={returnTo}>{base === '/blog' ? 'Style & Fit Guides' : 'Reviews'}</a> /{' '}
        <span aria-current="page">{title}</span>
      </nav>
      <EditorialHero
        title={title}
        intro={d.excerpt || ''}
        eyebrow={guideLabel(d)}
        layout={isGuide(d) ? 'text' : 'portrait'}
      />
      {(author || d.publishedAt) && (
        <p>
          {author && (
            <>By {author.url ? <Link href={author.url}>{author.name}</Link> : author.name}</>
          )}
          {d.publishedAt && (
            <>
              {author && ' · '}
              <time dateTime={d.publishedAt}>
                {new Date(d.publishedAt).toLocaleDateString('en-US', {
                  timeZone: 'UTC',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </time>
            </>
          )}
        </p>
      )}
      <AffiliateDisclosure active={associatesActive(settings)} />
      {isGuide(d) && !guideReady(d) && (
        <p className="preview-notice">
          Editorial draft: complete the original copy and confirm any methodology claims before
          publishing.
        </p>
      )}
      {photos.length > 0 && (
        <PhotoGallery
          photos={photos.map((photo, i) => (
            <ContentImage
              key={i}
              image={photo}
              width={760}
              height={570}
              sizes="(max-width: 767px) 90vw, 65vw"
              priority={i === 0}
            />
          ))}
          thumbnails={photos.map((photo, i) => (
            <ContentImage key={i} image={photo} width={80} height={80} />
          ))}
        />
      )}
      <article className="article-body">
        <RichTextContent
          value={d.body}
          settings={settings}
          sourceId={d._id}
          experience={experienceStatus(d)}
        />
        {d.videoUrl && (
          <Video
            url={d.videoUrl}
            title={`Video: ${title}`}
            transcript={d.transcript}
            captions={d.videoCaptionsUrl}
          />
        )}
      </article>
      {related.length ? (
        <section>
          <h2 className="headline-lg">Related reviews</h2>
          <CardGrid items={related} homepage />
        </section>
      ) : null}
      {categoryLinks.length > 0 && (
        <section className="article-body">
          <h2>Explore these clothing categories</h2>
          <ul>
            {categoryLinks.map((category) => (
              <li key={category._id}>
                <Link className="text-link" href={categoryPath(category)}>
                  {category.title} reviews and advice
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <GuideLinks guides={relatedGuides} />
      <JsonLd data={structured} />
      <JsonLd
        data={
          root
            ? breadcrumbStructuredData(
                [
                  { label: 'Home', href: '/' },
                  { label: 'Style & Fit Guides', href: '/blog' },
                  { label: title, href: `/blog/${encodeURIComponent(d.slug)}` },
                ],
                root,
              )
            : undefined
        }
      />
    </main>
  );
}
