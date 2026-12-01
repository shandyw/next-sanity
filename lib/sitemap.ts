import type { MetadataRoute } from 'next';
import type { Seo, DocumentContent, ClothingCategory } from './types';
import type { PortableTextBlock } from '@portabletext/types';
import { isGuide, guideReady, categoryIndexable, categoryPath } from './content-architecture';
import { canonicalUrl, indexingAllowed, siteUrl } from './seo';

export type SitemapDocument = {
  _id: string;
  _type: 'review' | 'blogPost' | 'look';
  slug: string;
  publishedAt?: string;
  seo?: Seo;
  demo?: boolean;
  favorite?: boolean;
  title?: string;
  excerpt?: string;
  body?: PortableTextBlock[];
  articleKind?: DocumentContent['articleKind'];
  methodologyConfirmed?: boolean;
};

export function documentPath(d: Pick<SitemapDocument, '_type' | 'slug'>) {
  const base = d._type === 'review' ? 'reviews' : d._type === 'look' ? 'looks' : 'blog';
  return `/${base}/${encodeURIComponent(d.slug)}`;
}

/** Defense in depth: even incorrectly projected draft/noindex records stay out. */
export function sitemapEligible(d: SitemapDocument, now = Date.now()) {
  if (
    !d._id ||
    d._id.startsWith('drafts.') ||
    d._id.startsWith('versions.') ||
    !d.slug?.trim() ||
    d.demo ||
    d.seo?.noindex ||
    !d.publishedAt ||
    !Number.isFinite(Date.parse(d.publishedAt)) ||
    Date.parse(d.publishedAt) > now
  )
    return false;
  if (isGuide(d) && !guideReady(d)) return false;
  return canonicalUrl(documentPath(d), d.seo?.canonicalUrl) === canonicalUrl(documentPath(d));
}

export function buildSitemap(
  documents: SitemapDocument[],
  siteNoindex = false,
  categories: ClothingCategory[] = [],
  reviews: DocumentContent[] = [],
): MetadataRoute.Sitemap {
  const root = siteUrl();
  if (!root || !indexingAllowed() || siteNoindex) return [];
  const published = documents.filter((d) => sitemapEligible(d));
  const paths = [
    '/',
    '/about',
    '/reviews',
    '/shop',
    '/shop/closet',
    '/support',
    '/privacy',
    '/disclosures',
  ];
  if (published.some((d) => d._type === 'blogPost')) paths.push('/blog');
  if (published.some((d) => d._type === 'review' && d.favorite)) paths.push('/my-faves');
  const entries: MetadataRoute.Sitemap = [
    ...paths.map((path) => ({ url: canonicalUrl(path) })),
    ...published.map((d) => ({ url: canonicalUrl(documentPath(d)), lastModified: d.publishedAt })),
    ...categories
      .filter((category) => categoryIndexable(category, reviews))
      .map((category) => ({ url: canonicalUrl(categoryPath(category)) })),
  ];
  return [...new Map(entries.map((entry) => [entry.url, entry])).values()];
}
