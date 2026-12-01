import {
  publishedSitemapDocuments,
  getPublishedSettings,
  getPublishedClothingCategories,
} from '@/lib/content';
import { getPublishedLooks } from '@/lib/looks';
import { buildSitemap } from '@/lib/sitemap';

// Match published-content cache lifetime, including slug changes/deletions.
export const revalidate = 300;
export default async function sitemap() {
  const [documents, looks, settings, categories] = await Promise.all([
    publishedSitemapDocuments(),
    getPublishedLooks(),
    getPublishedSettings(),
    getPublishedClothingCategories(),
  ]);
  return buildSitemap(
    [...documents, ...looks.map((look) => ({ ...look, _type: 'look' as const }))],
    settings.defaultSeo?.noindex,
    categories,
    documents.filter((d) => d._type === 'review'),
  );
}
