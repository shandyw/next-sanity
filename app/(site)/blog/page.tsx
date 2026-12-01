import { redirect } from 'next/navigation';
import { browse } from '@/lib/browse';
import { archiveSeo, archivePageRedirect } from '@/lib/archive-seo';
import { getDocuments } from '@/lib/content';
import { Archive } from '@/components/Archive';
import type { SearchParams } from '@/lib/types';
import { getPageMetadata } from '@/lib/metadata';
export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const all = await getDocuments('blogPost');
  const result = browse(all, params);
  const seo = archiveSeo('/blog', params, result.page, all.length === 0);
  return getPageMetadata(
    'Plus-Size Style & Fit Guides' + (result.page > 1 ? ` — Page ${result.page}` : ''),
    'Explore original plus-size fit guides, styling advice and fashion stories, with links to relevant reviews and outfit inspiration.',
    seo.path,
    seo.noindex,
  );
}
export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const all = await getDocuments('blogPost');
  const normalized = archivePageRedirect('/blog', params, browse(all, params).page);
  if (normalized) redirect(normalized);
  return <Archive all={all} params={params} kind="blogPost" />;
}
