/** Reserved exclusively for the removable Sanity fixtures. */
export const TEST_DOCUMENT_PREFIX = 'cgr-test-';

export function isTestDocument(document: { _id: string }) {
  return document._id.replace(/^drafts\./, '').startsWith(TEST_DOCUMENT_PREFIX);
}

/** Content visibility follows the existing password gate; launch defaults stay intact. */
export function prelaunchEnabled() {
  return process.env.COMING_SOON_ENABLED === 'true';
}

export function visibleForTesting<T extends { _id: string }>(documents: T[]) {
  return prelaunchEnabled() ? documents : documents.filter((d) => !isTestDocument(d));
}
