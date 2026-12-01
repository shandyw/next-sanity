import { isTestDocument } from './prelaunch';
import type { DocumentContent } from './types';
import { validCanonicalOverride, socialImageUrl } from './seo';
import {
  editorialAuthor,
  editorialTitle,
  editorialDescription,
  hasPlaceholderCopy,
} from './editorial';
import { isGuide, guideReady } from './content-architecture';

type EntityReference = { '@id': string };
type BreadcrumbData = {
  '@context': 'https://schema.org';
  '@type': 'BreadcrumbList';
  itemListElement: { '@type': 'ListItem'; position: number; name: string; item: string }[];
};

export function breadcrumbStructuredData(
  items: { label: string; href: string }[],
  root: URL,
): BreadcrumbData {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: new URL(item.href, root).href,
    })),
  };
}
type Organization = { '@type': 'Organization'; '@id': string; name: string; url: string };
type WebSite = {
  '@type': 'WebSite';
  '@id': string;
  name: string;
  url: string;
  publisher: EntityReference;
};
type ArticleData = {
  '@context': 'https://schema.org';
  '@type': 'Article' | 'BlogPosting';
  '@id': string;
  headline: string;
  description?: string;
  mainEntityOfPage: string;
  datePublished?: string;
  image?: string;
  author?: { '@type': 'Person'; name: string; url?: string };
  publisher: EntityReference;
};

export function siteStructuredData(root: URL): {
  '@context': 'https://schema.org';
  '@graph': [Organization, WebSite];
} {
  const organization = new URL('/#organization', root).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': organization, name: 'CurvyGirlReviews', url: root.href },
      {
        '@type': 'WebSite',
        '@id': new URL('/#website', root).href,
        name: 'CurvyGirlReviews',
        url: root.href,
        publisher: { '@id': organization },
      },
    ],
  };
}

/** Article is accurate without an invented overall rating or a Product offer. */
export function articleStructuredData(
  d: DocumentContent,
  base: string,
  root: URL,
): ArticleData | undefined {
  if (isTestDocument(d) || d.demo || hasPlaceholderCopy(d) || (isGuide(d) && !guideReady(d)))
    return;
  const url =
    validCanonicalOverride(d.seo?.canonicalUrl) ||
    new URL(`${base}/${encodeURIComponent(d.slug)}`, root).href;
  const image = socialImageUrl(d.featuredImage);
  const author = editorialAuthor(d);
  return {
    '@context': 'https://schema.org',
    '@type': d._type === 'review' ? 'Article' : 'BlogPosting',
    '@id': `${url}#article`,
    headline: editorialTitle(d),
    description: editorialDescription(d),
    mainEntityOfPage: url,
    ...(d.publishedAt ? { datePublished: d.publishedAt } : {}),
    ...(image ? { image } : {}),
    ...(author
      ? {
          author: {
            '@type': 'Person',
            name: author.name,
            ...(author.url ? { url: new URL(author.url, root).href } : {}),
          },
        }
      : {}),
    publisher: { '@id': new URL('/#organization', root).href },
  };
}

export function serializeJsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function collectionStructuredData(
  name: string,
  url: string,
  items: { name: string; url: string }[],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    url,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    },
  };
}
