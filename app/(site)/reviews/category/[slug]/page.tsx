import Link from 'next/link';
import { prelaunchEnabled } from '@/lib/prelaunch';
import { notFound } from 'next/navigation';
import { draftMode } from 'next/headers';
import { getClothingCategories, getDocuments, getSettings } from '@/lib/content';
import { getLooks } from '@/lib/looks';
import {
  categoryReady,
  categoryReviews,
  categoryLooks,
  categoryPath,
  publicGuide,
  sharedCategory,
} from '@/lib/content-architecture';
import { getPageMetadata } from '@/lib/metadata';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { EditorialHero } from '@/components/EditorialHero';
import { RichTextContent } from '@/components/RichTextContent';
import { CardGrid } from '@/components/CardGrid';
import { GuideLinks } from '@/components/GuideLinks';
import { JsonLd } from '@/components/JsonLd';
import { canonicalUrl, siteUrl } from '@/lib/seo';
import { editorialTitle } from '@/lib/editorial';
import { collectionStructuredData } from '@/lib/structured-data';

type Props = { params: Promise<{ slug: string }> };
async function categoryContent(slug: string) {
  const [categories, reviews, draft] = await Promise.all([
    getClothingCategories(),
    getDocuments('review'),
    draftMode(),
  ]);
  const category = categories.find((c) => c.slug === slug);
  if (!category || (!prelaunchEnabled() && !draft.isEnabled && !categoryReady(category, reviews)))
    return;
  return { category, reviews, ready: categoryReady(category, reviews) };
}
export async function generateMetadata({ params }: Props) {
  const content = await categoryContent((await params).slug);
  if (!content) return { title: 'Category not found', robots: { index: false } };
  const { category, ready } = content;
  return getPageMetadata(
    `Plus-Size ${category.title}: Reviews & Fit Advice`,
    category.landingPage?.intro || '',
    categoryPath(category),
    !ready,
    { seo: category.landingPage?.seo, image: category.homepageImage },
  );
}
export default async function CategoryPage({ params }: Props) {
  const content = await categoryContent((await params).slug);
  if (!content) notFound();
  const { category, reviews, ready } = content;
  const [settings, posts, looks] = await Promise.all([
    getSettings(),
    getDocuments('blogPost'),
    getLooks(),
  ]);
  const guides = posts
    .filter((d) => publicGuide(d) && sharedCategory(d.clothingCategories, [category]))
    .slice(0, 3);
  const outfits = categoryLooks(category, looks);
  const featured = categoryReviews(category, reviews).slice(0, 12);
  const title = `Plus-Size ${category.title}: Reviews & Fit Advice`;
  const root = siteUrl();
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Reviews', href: '/reviews' },
          { label: category.title, href: categoryPath(category) },
        ]}
      />
      <main id="main" className="container">
        <EditorialHero title={title} intro={category.landingPage?.intro} layout="text" />
        {!ready && (
          <p className="preview-notice">
            Editorial draft: add original category advice and a genuine published review before
            making this page public.
          </p>
        )}
        <article className="article-body">
          <RichTextContent
            value={category.landingPage?.guidance}
            settings={settings}
            sourceId={category._id}
          />
        </article>
        <section>
          <h2>{category.title} reviews and fit notes</h2>
          <CardGrid items={featured} homepage />
        </section>
        <GuideLinks guides={guides} />
        {outfits.length > 0 && (
          <section className="article-body">
            <h2>Outfit inspiration</h2>
            <p>
              Editorial Looks offer styling ideas; individual reviews explain the testing context.
            </p>
            <ul>
              {outfits.map((look) => (
                <li key={look._id}>
                  <Link className="text-link" href={`/looks/${encodeURIComponent(look.slug)}`}>
                    {look.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p>
          <Link
            className="text-link"
            href={`/reviews?category=${encodeURIComponent(category.slug)}`}
          >
            Browse all {category.title.toLowerCase()} reviews
          </Link>
        </p>
        {root && ready && (
          <JsonLd
            data={collectionStructuredData(
              title,
              canonicalUrl(categoryPath(category), category.landingPage?.seo?.canonicalUrl),
              featured.map((d) => ({
                name: editorialTitle(d),
                url: new URL(`/reviews/${encodeURIComponent(d.slug)}`, root).href,
              })),
            )}
          />
        )}
      </main>
    </>
  );
}
