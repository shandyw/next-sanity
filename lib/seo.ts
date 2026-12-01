import { createImageUrlBuilder } from '@sanity/image-url';
import type { ContentPhoto } from './types';
import type { Metadata } from 'next';
import type { DocumentContent, Seo } from './types';
import { editorialTitle, editorialDescription } from './editorial';
export function siteUrl() {
  try {
    const url = process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined;
    return url &&
      !url.username &&
      !url.password &&
      (url.protocol === 'https:' ||
        (process.env.NODE_ENV !== 'production' && url.protocol === 'http:'))
      ? new URL(url.origin)
      : undefined;
  } catch {
    return undefined;
  }
}
/** NODE_ENV alone cannot distinguish production from a Vercel preview build. */
export function indexingAllowed() {
  return (
    process.env.NODE_ENV === 'production' &&
    !!siteUrl() &&
    process.env.SEO_NOINDEX !== 'true' &&
    process.env.COMING_SOON_ENABLED !== 'true' &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production')
  );
}
export function validCanonicalOverride(value?: string): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return;
    return url.href;
  } catch {
    return;
  }
}
export function canonicalUrl(path: string, override?: string): string {
  const exceptional = validCanonicalOverride(override);
  if (exceptional) return exceptional;
  const root = siteUrl();
  return root ? new URL(path, root).href : path;
}
export type SeoContext = { preview?: boolean; defaults?: Seo; seo?: Seo; image?: ContentPhoto };
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  noindex = false,
  context: SeoContext = {},
): Metadata {
  const { defaults, seo } = context;
  const resolvedTitle = seo?.title?.trim() || title || defaults?.title || 'CurvyGirlReviews';
  const resolvedDescription =
    seo?.description?.trim() ||
    description ||
    defaults?.description ||
    'Real Curves. Unfiltered Reviews.';
  const canonical = canonicalUrl(path, seo?.canonicalUrl);
  const selectedImage = seo?.socialImage || context.image || defaults?.socialImage;
  const image = socialImageUrl(selectedImage) || '/img/curvy.png';
  return {
    title: resolvedTitle,
    description: resolvedDescription,
    alternates: { canonical },
    // Explicit at every leaf: robots: undefined would clear the parent's rule.
    robots: {
      index: !(
        noindex ||
        seo?.noindex ||
        defaults?.noindex ||
        context.preview ||
        !indexingAllowed()
      ),
      follow: !context.preview && process.env.COMING_SOON_ENABLED !== 'true',
    },
    openGraph: {
      title: resolvedTitle,
      description: resolvedDescription,
      url: canonical,
      type: 'website',
      siteName: 'CurvyGirlReviews',
      images: [{ url: image, alt: selectedImage?.alt || 'CurvyGirlReviews pink hanger logo' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: resolvedDescription,
      images: [image],
    },
  };
}
export function socialImageUrl(image: ContentPhoto | undefined) {
  if (
    image?.asset?._ref &&
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID &&
    process.env.NEXT_PUBLIC_SANITY_DATASET
  )
    return createImageUrlBuilder({
      projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
      dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
    })
      .image(image)
      .width(1200)
      .height(630)
      .fit('crop')
      .auto('format')
      .url();
  return image?.asset?.url;
}
export function documentMetadata(
  d: DocumentContent,
  path: string,
  context: SeoContext = {},
): Metadata {
  const metadata = pageMetadata(editorialTitle(d), editorialDescription(d), path, !!d.demo, {
    ...context,
    seo: d.seo,
    image: d.featuredImage,
  });
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, type: 'article', publishedTime: d.publishedAt },
  };
}
