import { redirect } from 'next/navigation';
import { browse } from '@/lib/browse';
import { archiveSeo, archivePageRedirect } from '@/lib/archive-seo';
import { getDocuments } from '@/lib/content';
import { Archive } from '@/components/Archive';
import type { SearchParams } from '@/lib/types';
import { getPageMetadata } from '@/lib/metadata';
export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const all = (await getDocuments('review')).filter((d) => d.favorite);
  const result = browse(all, params);
  const seo = archiveSeo('/my-faves', params, result.page, all.length === 0);
  return getPageMetadata(
    'My Faves' + (result.page > 1 ? ` — Page ${result.page}` : ''),
    'Explore Shandy’s favorite clothing reviews and revisit the pieces worth another look.',
    seo.path,
    seo.noindex,
  );
}
export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const all = await getDocuments('review');
  const normalized = archivePageRedirect(
    '/my-faves',
    params,
    browse(
      all.filter((d) => d.favorite),
      params,
    ).page,
  );
  if (normalized) redirect(normalized);
  return <Archive all={all.filter((d) => d.favorite)} params={params} kind="favorites" />;
}
