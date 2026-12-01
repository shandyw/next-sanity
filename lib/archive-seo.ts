import { archiveUrl } from './browse';
import type { SearchParams } from './types';

/** Tracking parameters don't change content; filters/search do. */
export function archiveSeo(base: string, params: SearchParams, page: number, empty = false) {
  const filtered = Object.entries(params).some(
    ([key, value]) =>
      key !== 'page' &&
      !/^utm_/i.test(key) &&
      !['gclid', 'fbclid', 'msclkid'].includes(key) &&
      (Array.isArray(value) ? value : [value]).some((v) => !!v?.trim()),
  );
  return { path: page > 1 ? `${base}?page=${page}` : base, noindex: filtered || empty };
}

/** Keep browse()'s safe clamping but redirect duplicate invalid URL variants. */
export function archivePageRedirect(base: string, params: SearchParams, page: number) {
  if (params.page === undefined) return;
  if (page > 1 && params.page === String(page)) return;
  return archiveUrl(base, params, page);
}
