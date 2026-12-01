import { browse } from '@/lib/browse';
import { archiveSeo, archivePageRedirect } from '@/lib/archive-seo';
import { getDocuments, getSettings, getCategoryLinks } from '@/lib/content';
import { categoryPath } from '@/lib/content-architecture';
import { Archive } from '@/components/Archive';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { SearchParams } from '@/lib/types';
import { getPageMetadata } from '@/lib/metadata';
import { redirect, notFound } from 'next/navigation';
export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const all = await getDocuments('review');
  const result = browse(all, params);
  const seo = archiveSeo('/reviews', params, result.page, false);
  return getPageMetadata(
    'Plus-Size Clothing Reviews' + (result.page > 1 ? ` — Page ${result.page}` : ''),
    'Browse honest plus-size clothing reviews and practical fit notes from a size 16–18 perspective.',
    seo.path,
    seo.noindex,
  );
}
export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const [all, settings, categories] = await Promise.all([
    getDocuments('review'),
    getSettings(),
    getCategoryLinks(),
  ]);
  if (typeof params.review === 'string') {
    const match = all.find((d) => d._id === params.review || d.slug === params.review);
    if (match) redirect('/reviews/' + match.slug);
    notFound();
  }
  const normalized = archivePageRedirect('/reviews', params, browse(all, params).page);
  if (normalized) redirect(normalized);
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Reviews', href: '/reviews' },
        ]}
      />
      <Archive
        all={all}
        params={params}
        kind="review"
        heroPhotos={settings.reviewsHero}
        categoryLinks={categories.map((c) => ({ title: c.title, href: categoryPath(c) }))}
      />
    </>
  );
}
