import { notFound } from 'next/navigation';
import { getDocument } from '@/lib/content';
import { Article } from '@/components/Article';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { getDocumentMetadata } from '@/lib/metadata';
import type { SearchParams } from '@/lib/types';
import { editorialTitle } from '@/lib/editorial';
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const d = await getDocument('review', slug);
  return d
    ? getDocumentMetadata(d, '/reviews/' + encodeURIComponent(slug))
    : { title: 'Article not found', robots: { index: false } };
}
export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const d = await getDocument('review', slug);
  if (!d) notFound();
  const from = (await searchParams).from;
  const returnTo =
    typeof from === 'string' && /^\/(reviews|blog|my-faves)(\?|$)/.test(from) ? from : '/reviews';
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Reviews', href: '/reviews' },
          { label: editorialTitle(d), href: `/reviews/${encodeURIComponent(slug)}` },
        ]}
      />
      <Article document={d} returnTo={returnTo} base="/reviews" />
    </>
  );
}
