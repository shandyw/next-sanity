import 'server-only';
import { cache } from 'react';
import { draftMode } from 'next/headers';
import { getSettings } from './content';
import { documentMetadata, pageMetadata, type SeoContext } from './seo';
import type { DocumentContent } from './types';
import { isGuide, guideReady } from './content-architecture';

export const metadataContext = cache(async (): Promise<SeoContext> => {
  const [draft, settings] = await Promise.all([draftMode(), getSettings()]);
  return { preview: draft.isEnabled, defaults: settings.defaultSeo };
});

export async function getPageMetadata(
  title: string,
  description: string,
  path: string,
  noindex = false,
  options: Pick<SeoContext, 'seo' | 'image'> = {},
) {
  return pageMetadata(title, description, path, noindex, {
    ...(await metadataContext()),
    ...options,
  });
}

export async function getDocumentMetadata(document: DocumentContent, path: string) {
  const excluded = isGuide(document) && !guideReady(document);
  return documentMetadata(
    excluded ? { ...document, seo: { ...document.seo, noindex: true } } : document,
    path,
    await metadataContext(),
  );
}
