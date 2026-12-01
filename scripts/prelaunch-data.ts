import type { SanityDocument } from '@sanity/client';
import { TEST_DOCUMENT_PREFIX } from '../lib/prelaunch';
import { reviewSections } from '../lib/review-layout';

export type Category = { _id: string; title: string; slug: { current: string } };
export type SeedImage = {
  image: { _type: 'image'; asset: { _type: 'reference'; _ref: string } };
  alt: string;
  sourceKind: 'licensed' | 'original' | 'aiGenerated';
};
export type SeedDocument = Pick<SanityDocument, '_id' | '_type'> & Record<string, unknown>;

/** Only seeded documents may have their internal references detached for cleanup. */
export function seedReferenceFields(document: SeedDocument, seededIds: Set<string>): string[] {
  function referencesSeed(value: unknown): boolean {
    if (Array.isArray(value)) return value.some(referencesSeed);
    if (!value || typeof value !== 'object') return false;
    const object = value as Record<string, unknown>;
    return (
      (typeof object._ref === 'string' && seededIds.has(object._ref)) ||
      Object.values(object).some(referencesSeed)
    );
  }
  return Object.keys(document).filter(
    (key) => !key.startsWith('_') && referencesSeed(document[key]),
  );
}
const id = (value: string) => TEST_DOCUMENT_PREFIX + value;
const ref = (value: string) => ({ _type: 'reference', _ref: value });
const refs = (values: string[]) => values.map((value, i) => ({ ...ref(value), _key: `ref-${i}` }));
const slug = (value: string) => ({ _type: 'slug', current: id(value) });
const notice =
  'Synthetic pre-launch fixture. No item was purchased, worn or tested; images are illustrations, not this product.';
const body = (text: string) => [
  {
    _type: 'block',
    _key: 'paragraph',
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: 'text', marks: [], text }],
  },
];
const publishedAt = (i: number) => new Date(Date.UTC(2026, 0, 1, 12, i)).toISOString();
const seo = { _type: 'seo', noindex: true };
const videoUrl =
  '/videos/smiling-woman-posing-in-front-of-clothing-rack-2026-10-03-03-59-46-utc.mp4';
const occasions = [
  'dateNight',
  'weekendCasual',
  'workwear',
  'vacation',
  'everyday',
  'specialOccasion',
];
const verdicts = [
  'Promising shape; compare the size chart.',
  'Roomy cut; check the garment length.',
  'Snug waist; consider another size.',
  'Mixed proportions; compare your measurements.',
];
const styles = ['Relaxed everyday', 'Structured occasion'];

/** Pure deterministic builder: no API writes, settings changes, uploads or genuine document edits. */
export function buildSeedDocuments(categories: Category[], images: SeedImage[]): SeedDocument[] {
  const docs: SeedDocument[] = [];
  const photo = (i: number) =>
    images.length
      ? {
          ...images[i % images.length].image,
          alt: `[TEST] Illustrative styling image: ${images[i % images.length].alt}. Not the reviewed product.`,
        }
      : undefined;
  const cover = (i: number) =>
    images.length
      ? {
          _type: 'lookImageEntry',
          ...images[i % images.length],
          alt: `[TEST] Styling illustration: ${images[i % images.length].alt}`,
        }
      : undefined;
  for (let i = 0; i < 3; i++)
    docs.push({
      _id: id(`brand-${i}`),
      _type: 'brand',
      title: `[TEST] Studio Label ${i + 1}`,
      slug: slug(`brand-${i}`),
    });
  docs.push({ _id: id('author'), _type: 'author', name: '[TEST] Fixture author', bio: notice });
  docs.push({
    _id: id('blog-category'),
    _type: 'blogCategory',
    title: '[TEST] Styling notebook',
    slug: slug('styling-notebook'),
  });
  const finds: string[] = [];
  const reviews: string[] = [];
  categories.forEach((category, categoryIndex) => {
    for (let variant = 0; variant < 2; variant++) {
      const i = categoryIndex * 2 + variant;
      const key = `${category.slug.current}-${variant + 1}`;
      const findId = id(`find-${key}`);
      const reviewId = id(`review-${key}`);
      finds.push(findId);
      reviews.push(reviewId);
      // Valid-shaped synthetic identity, NEVER a working affiliate/product recommendation.
      // Both the unavailable status and findAmazonLink's reserved-ID guard disable outbound links.
      const asin = `TST${String(i + 1).padStart(7, '0')}`;
      docs.push({
        _id: findId,
        _type: 'find',
        title: `[TEST] ${styles[variant]} ${category.title.toLowerCase()}`,
        slug: slug(`find-${key}`),
        category: ref(category._id),
        asin,
        amazonUrl: `https://www.amazon.com/dp/${asin}`,
        linkStatus: 'unavailable',
        experienceStatus: 'notTested',
        description: `${notice} ${styles[variant]} silhouette for browsing ${category.title.toLowerCase()}.`,
        notes:
          'Reserved test identity, not a real ASIN. Do not activate, monitor or use for shopping.',
      });
      const fit = ['trueToSize', 'runsSmall', 'runsLarge', 'mixed'][i % 4];
      const testedBy = ['shandy', 'shannequin', 'both'][i % 3];
      const format = ['written', 'video', 'both'][i % 3];
      docs.push({
        _id: reviewId,
        _type: 'review',
        title: `[TEST] ${styles[variant]} ${category.title.toLowerCase()}: ${['easy layers', 'a closer fit'][variant]}`,
        slug: slug(`review-${key}`),
        primaryFind: ref(findId),
        categories: refs([category._id]),
        brand: ref(id(`brand-${i % 3}`)),
        publishedAt: publishedAt(i),
        seo,
        excerpt: `${notice} Fictional ${category.title.toLowerCase()} fit scenario for a ${variant ? 'structured' : 'relaxed'} silhouette.`,
        experienceStatus: 'curated',
        acquisitionSource: 'other',
        acquisitionNote: 'Synthetic fixture; no item acquired.',
        format,
        sizeWorn: ['16', '18', '20', '1X', '2X'][i % 5],
        favorite: i % 3 === 0,
        finalVerdict: i % 5 ? `[TEST] ${verdicts[i % 4]}` : undefined,
        reviewSections: Object.fromEntries(
          reviewSections.map(({ key, heading }) => [
            key,
            {
              ...(i % 4 ? { heading } : {}),
              copy: body(
                `${notice} ${heading}: ${verdicts[(i + key.length) % 4]} This fictional scenario demonstrates practical sizing advice in this section.`,
              ),
            },
          ]),
        ),
        ...(i % 6 !== 0
          ? {
              featuredImage: photo(i),
              photos: [photo(i), photo(i + 1)].filter(Boolean).map((p, n) => ({
                ...p,
                _key: `photo-${n}`,
                ...(n ? { caption: 'Test illustration, not a product try-on' } : {}),
              })),
            }
          : {}),
        ...(format !== 'written'
          ? {
              videoUrl,
              transcript: `${notice} An illustrative fashion clip shows a woman posing by a clothing rack. It does not show the seeded product.`,
              videoCaptionsUrl: '/captions/prelaunch-illustration.vtt',
            }
          : {}),
        ...(i % 4 !== 0
          ? {
              fitCheck: {
                _type: 'fitCheck',
                enabled: true,
                testedBy,
                ...(testedBy !== 'shannequin'
                  ? {
                      shandy: {
                        overallFit: fit,
                        stretchRating: (i % 5) + 1,
                        bustFit: '[TEST] Room at the bust',
                        waistFit: '[TEST] Defined waistband',
                        hipFit: '[TEST] Room through hips',
                        length: '[TEST] Mid-length',
                        sittingComfort: '[TEST] Fictional seated comfort',
                        movementComfort: '[TEST] Fictional movement note',
                        undergarments: '[TEST] Standard bra scenario',
                        notes: notice,
                      },
                    }
                  : {}),
                ...(testedBy !== 'shandy'
                  ? {
                      shannequin: {
                        sizeDisplayed: '18',
                        visualFit: ['trueToSize', 'snug', 'loose', 'mixed'][i % 4],
                        drape: '[TEST] Soft drape',
                        garmentLength: '[TEST] Mid-length',
                        notes: notice,
                      },
                    }
                  : {}),
                highlights: [
                  ['generousHipRoom', 'stretchyFabric'],
                  ['snugWaistband', 'minimalStretch'],
                  ['bustFriendly', 'adjustableFit'],
                ][i % 3],
              },
            }
          : { fitCheck: { _type: 'fitCheck', enabled: false } }),
        ...(i % 7 === 0 ? { readerProvided: true, senderNamePermission: false } : {}),
        ...(i % 7 === 1
          ? {
              readerProvided: true,
              senderNamePermission: true,
              senderDisplayName: '[TEST] Fictional reader',
              thankYouMessage: '[TEST] Example acknowledgment, no actual gift.',
            }
          : {}),
        ...(i % 3 === 0
          ? { shannequinQuote: '[TEST] A fictional silhouette observation for this layout.' }
          : {}),
      });
    }
  });
  if (!finds.length) throw new Error('No published clothing categories found; nothing to seed.');
  for (let i = 0; i < 12; i++)
    docs.push({
      _id: id(`look-${i + 1}`),
      _type: 'look',
      title: `[TEST] ${occasions[i % 6]} outfit ${i + 1}`,
      slug: slug(`look-${i + 1}`),
      occasion: occasions[i % 6],
      publishedAt: publishedAt(100 + i),
      seo,
      description: `${notice} A layered outfit combining contrasting shapes with comfortable basics.`,
      ...(i !== 0 ? { coverImage: cover(i) } : {}),
      ...(i % 3 === 0
        ? {
            variations: [
              {
                _key: 'variation',
                _type: 'object',
                stylePreset: occasions[(i + 1) % 6],
                image: cover(i + 1),
              },
            ],
          }
        : {}),
      items: Array.from({ length: Math.min(5, finds.length) }, (_, n) => ({
        _key: `item-${n}`,
        _type: 'object',
        find: ref(finds[(i * 4 + n) % finds.length]),
        role: ['Base layer', 'Statement piece', 'Shoes', 'Layer', 'Alternative'][n],
        placementRole: n === 4 ? 'alternative' : 'essential',
        stylingNote: `[TEST] ${n % 2 ? 'Balance the shape with a relaxed layer.' : 'Use a simple base to anchor the outfit.'}`,
        ...(i % 2 === 0 ? { hotspot: { x: 15 + n * 15, y: 20 + n * 12 } } : {}),
      })),
    });
  // Cover all guide types that do not require claiming verified real review practices.
  for (let i = 0; i < 13; i++)
    docs.push({
      _id: id(`guide-${i + 1}`),
      _type: 'blogPost',
      title: `[TEST] ${categories[i % categories.length].title} ${['fit notes', 'styling ideas', 'wardrobe story'][i % 3]} ${i + 1}`,
      slug: slug(`guide-${i + 1}`),
      articleKind: ['fitGuide', 'styleGuide', 'story'][i % 3],
      publishedAt: publishedAt(200 + i),
      seo,
      author: ref(id('author')),
      excerpt: `${notice} A sample guide to comparing shapes, layers and garment measurements.`,
      body: body(
        `${notice} Start with the size chart, compare measurements, and consider the silhouette alongside pieces you already own. These general examples exist only to exercise guide layouts and related content.`,
      ),
      categories: refs([id('blog-category')]),
      clothingCategories: refs(categories.filter((_, n) => n % 13 === i % 13).map((c) => c._id)),
      relatedReviews: refs([reviews[i % reviews.length], reviews[(i + 1) % reviews.length]]),
      ...(i % 2 ? { featuredImage: photo(i) } : {}),
    });
  return JSON.parse(JSON.stringify(docs));
}
