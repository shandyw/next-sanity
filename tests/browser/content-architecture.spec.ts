import { test, expect } from '@playwright/test';
import { build } from 'esbuild';

let fixture: string;
test.beforeAll(async () => {
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
      import React from 'react';import {createRoot} from 'react-dom/client';
      import CategoryPage,{generateMetadata} from './app/(site)/reviews/category/[slug]/page';
      import {Article} from './components/Article';import {Header} from './components/Header';import {getDocumentMetadata} from './lib/metadata';
      const root=createRoot(document.getElementById('fixture'));
      const paragraph=(text,key='copy',markDefs=[],marks=[])=>({_type:'block',_key:key,style:'normal',markDefs,children:[{_type:'span',_key:key+'-span',text,marks}]});
      const category={_id:'category-jeans',slug:'jeans',title:'Jeans',landingPage:{enabled:true,intro:'Original advice about choosing jeans.',guidance:[paragraph('Compare the details that matter to your own fit.')]}};
      const review={_id:'review-one',_type:'review',slug:'review-one',title:'An original jeans review',excerpt:'Original observations, with their actual limits.',publishedAt:'2026-01-01T00:00:00Z',categories:[category]};
      const guide={_id:'guide-one',_type:'blogPost',articleKind:'fitGuide',slug:'fit-guide',title:'A useful fit guide',excerpt:'Original sizing advice.',publishedAt:'2026-01-01T00:00:00Z',author:{name:'Shandy'},clothingCategories:[category],relatedReviews:[{slug:'review-one',title:review.title}],body:[paragraph('Read the original jeans review.','link',[{_type:'link',_key:'review',href:'/reviews/review-one'}],['review'])]};
      window.phase4Categories=[category];window.phase4Documents=[review,guide];window.phase4Preview=false;
      window.renderGuide=async(methodology=false)=>{const d=methodology?{...guide,articleKind:'methodology',methodologyConfirmed:false}:guide;window.phase4Metadata=await getDocumentMetadata(d,'/blog/fit-guide');root.render(await Article({document:d,returnTo:'/blog',base:'/blog'}));};
      window.renderCategory=async(enabled=true,withReviews=true,preview=false)=>{window.phase4Categories=[{...category,landingPage:{...category.landingPage,enabled}}];window.phase4Documents=withReviews?[review,guide]:[guide];window.phase4Preview=preview;window.phase4NotFound=false;window.phase4Metadata=await generateMetadata({params:Promise.resolve({slug:'jeans'})});try{root.render(await CategoryPage({params:Promise.resolve({slug:'jeans'})}));}catch(e){if(!String(e).includes('NEXT_HTTP_ERROR_FALLBACK;404'))throw e;window.phase4NotFound=true;root.render(<main><h1>Unavailable category</h1></main>);}};
      window.renderHeader=(hasGuides=true)=>root.render(<Header hasGuides={hasGuides} saveableIds={[]}/>);
      window.renderGuide();
    `,
    },
    bundle: true,
    write: false,
    platform: 'browser',
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.SITE_URL': '"https://example.test"',
      'process.env.VERCEL_ENV': '"production"',
      'process.env.SEO_NOINDEX': '"false"',
      'process.env.COMING_SOON_ENABLED': '"false"',
      'process.env.NEXT_PUBLIC_SANITY_PROJECT_ID': 'undefined',
      'process.env.NEXT_PUBLIC_SANITY_DATASET': 'undefined',
    },
    plugins: [
      {
        name: 'read-only-editorial-fixtures',
        setup(builder) {
          builder.onResolve(
            {
              filter:
                /^(server-only|next\/link|next\/headers|next\/navigation|next-sanity|@\/lib\/content|\.\/content|@\/lib\/looks|@\/components\/EditorialHero|\.\/EditorialHero|@\/components\/ContentImage|\.\/ContentImage)$/,
            },
            (args) => ({ path: args.path, namespace: 'fixture' }),
          );
          builder.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
            loader: 'tsx',
            resolveDir: process.cwd(),
            contents:
              args.path === 'server-only'
                ? ''
                : args.path === 'next/link'
                  ? 'export default function Link(props){return <a {...props}/>;}'
                  : args.path === 'next/headers'
                    ? 'export const draftMode=async()=>({isEnabled:window.phase4Preview});'
                    : args.path === 'next/navigation'
                      ? "export const usePathname=()=>'/blog';export const notFound=()=>{throw Error('NEXT_HTTP_ERROR_FALLBACK;404')};"
                      : args.path === 'next-sanity'
                        ? 'export const stegaClean=value=>value;'
                        : ['@/lib/content', './content'].includes(args.path)
                          ? "import {publicGuide} from './lib/content-architecture';export const demoEnabled=false;export const getDocuments=async(type)=>window.phase4Documents.filter(d=>d._type===type);export const getSettings=async()=>({});export const getContent=async()=>({});export const getClothingCategories=async()=>window.phase4Categories;export const getCategoryLinks=async()=>window.phase4Categories;export const getPublicGuides=async()=>window.phase4Documents.filter(publicGuide);"
                          : args.path === '@/lib/looks'
                            ? 'export const getLooks=async()=>[];export const findAmazonLink=()=>undefined;'
                            : args.path.endsWith('EditorialHero')
                              ? 'export function EditorialHero({title,intro}){return <header><h1>{title}</h1><p>{intro}</p></header>;}'
                              : "export function ContentImage({image}){return image?<img src='/img/curvy.png' alt={image.alt||'Fixture photograph'}/>:null;}",
          }));
        },
      },
    ],
  });
  fixture = result.outputFiles[0].text;
});

async function open(page: import('@playwright/test').Page) {
  await page.route('**/phase4-fixture', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<html lang="en"><head><title>Editorial architecture fixture</title></head><body><div id="fixture"></div></body></html>',
    }),
  );
  await page.goto('/phase4-fixture');
  await page.addScriptTag({ content: fixture });
  await expect(
    page.getByRole('heading', { name: 'A useful fit guide', exact: true }),
  ).toBeVisible();
}

test('guides render original body and internal links without review-only placeholders', async ({
  page,
}) => {
  await open(page);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Read the original jeans review.' })).toHaveAttribute(
    'href',
    '/reviews/review-one',
  );
  await expect(page.getByRole('heading', { name: 'The review', exact: true })).toHaveCount(0);
  await expect(page.locator('.image-placeholder')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Jeans reviews and advice' })).toHaveAttribute(
    'href',
    '/reviews/category/jeans',
  );
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { phase4Metadata: { robots: { index: boolean } } }).phase4Metadata
          .robots.index,
    ),
  ).toBe(true);
  await page.evaluate(() =>
    (window as unknown as { renderGuide: (methodology: boolean) => Promise<void> }).renderGuide(
      true,
    ),
  );
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { phase4Metadata: { robots: { index: boolean } } }).phase4Metadata
          .robots.index,
    ),
  ).toBe(false);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1); // Breadcrumb only; no unconfirmed Article.
});

test('category publication gates prevent thin pages while ready pages expose relevant links and schema', async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() =>
    (window as unknown as { renderCategory: () => Promise<void> }).renderCategory(),
  );
  await expect(
    page.getByRole('heading', { name: 'Plus-Size Jeans: Reviews & Fit Advice', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Read the review: An original jeans review' }),
  ).toHaveAttribute('href', '/reviews/review-one');
  await expect(page.getByRole('link', { name: 'A useful fit guide', exact: true })).toHaveAttribute(
    'href',
    '/blog/fit-guide',
  );
  const schema = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent || '{}')));
  expect(
    schema.find((node) => node['@type'] === 'CollectionPage').mainEntity.itemListElement,
  ).toHaveLength(1);
  await page.evaluate(() =>
    (
      window as unknown as { renderCategory: (enabled: boolean, reviews: boolean) => Promise<void> }
    ).renderCategory(true, false),
  );
  expect(
    await page.evaluate(() => (window as unknown as { phase4NotFound: boolean }).phase4NotFound),
  ).toBe(true);
  await page.evaluate(() =>
    (
      window as unknown as {
        renderCategory: (enabled: boolean, reviews: boolean, preview: boolean) => Promise<void>;
      }
    ).renderCategory(false, false, true),
  );
  await expect(page.locator('main .preview-notice')).toContainText('Editorial draft');
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { phase4Metadata: { robots: { index: boolean; follow: boolean } } })
          .phase4Metadata.robots,
    ),
  ).toEqual({ index: false, follow: false });
});

test('nonexistent category pages return real 404 and noindex responses', async ({ request }) => {
  const response = await request.get('/reviews/category/seo-verification-nonexistent', {
    headers: { 'User-Agent': 'Twitterbot' },
  });
  expect(response.status()).toBe(404);
  expect(await response.text()).toContain('noindex');
});

test('published-guide navigation stays accessible and fits desktop and mobile widths', async ({
  page,
}) => {
  await page.goto('/');
  const styles = await page.locator('style').allTextContents();
  const htmlClass = await page.locator('html').getAttribute('class');
  await open(page);
  await page.evaluate((value) => {
    document.documentElement.className = value || '';
  }, htmlClass);
  for (const content of styles) await page.addStyleTag({ content });
  for (const width of [1440, 1280, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() =>
      (window as unknown as { renderHeader: (shown?: boolean) => void }).renderHeader(),
    );
    const toggle = page.getByRole('button', { name: 'Open menu', exact: true });
    if (await toggle.isVisible()) await toggle.click();
    const guideLink = page.getByRole('link', { name: 'Style Guides', exact: true });
    await expect(guideLink).toBeVisible();
    await expect(guideLink).toHaveAttribute('href', '/blog');
    await expect(guideLink).toHaveAttribute('aria-current', 'page');
    await guideLink.focus();
    await expect(guideLink).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.evaluate(() =>
    (window as unknown as { renderHeader: (shown: boolean) => void }).renderHeader(false),
  );
  await expect(page.getByRole('link', { name: 'Style Guides', exact: true })).toHaveCount(0);
});
