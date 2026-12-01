# SEO Phase 2 — technical foundation

November 30, 2026. Approved local implementation following [the roadmap](SEO-IMPLEMENTATION-ROADMAP.md). No production CMS documents, Google account settings or deployments were changed. The public test reviews have not been unpublished, rewritten or silently excluded; their editorial treatment remains an owner decision.

## Implemented behavior

### Metadata and indexability

All public metadata routes now use `lib/metadata.ts` to combine the current draft state, site defaults and page/document settings before invoking the shared metadata helper. Every leaf emits an explicit robots directive; a child cannot accidentally clear inherited draft noindex by returning `robots: undefined`.

Indexing is allowed only with a valid production HTTPS `SITE_URL`, production Node mode, no explicit `SEO_NOINDEX=true`, and either Vercel's production environment or a non-Vercel production deployment. Local development and Vercel preview/development receive noindex metadata, an empty sitemap and an HTTP noindex header. Draft preview uses `noindex, nofollow` at the leaf. A document or site-level exclusion cannot be overridden by a page opting into indexing.

`SEO_NOINDEX` is documented in `.env.example`; deployment exclusions and HTTP headers are build-environment configuration. Set them **before building**, and rebuild when changing those deployment settings. Vercel protection/custom-domain account settings remain a separate owner verification.

Existing title/description/social-image overrides remain optional. Blank values fall back to actual editorial content, then site defaults and the brand fallback. Site Settings' default SEO title/description now apply to homepage metadata, its social image is used where a document has none, and an optional title template controls the brand suffix. Look OG and Twitter images now use the same selected image. No headline, photo layout, font, color or shopping behavior was changed.

Reviews, Blog and My Faves now have distinct archive descriptions. Empty Blog and My Faves archives are noindex. Search/filter variants remain noindex with a clean canonical. Genuine pagination uses its own `?page=n` canonical and page-number title; campaign parameters do not make an otherwise indexable Reviews archive noindex. Invalid, repeated, leading-zero, out-of-range and redundant page-one variants redirect to the normalized archive URL while keeping applicable filters. The existing safe clamping in `browse()` remains intact.

### Sanity controls

Extended the **existing** reusable `seo` object with optional `noindex` and exceptional `canonicalUrl` fields. The canonical validator accepts absolute HTTPS URLs without credentials, query or fragment, including an intentional cross-domain original. Invalid stored overrides fall back safely to the page's own canonical. Canonical overrides are hidden in global Site Settings so one exceptional article URL cannot become a sitewide canonical.

An optional Site Settings `titleTemplate` must contain `%s` exactly once. Missing or invalid values retain `%s | CurvyGirlReviews`. SEO title/description length guidance is advisory rather than a mandatory publishing barrier. The noindex field on Site Settings intentionally excludes the whole site; descriptions explain its scope. No editor is required to fill SEO fields on every document, and no migration or bulk update was run.

### Sitemap and robots

The sitemap uses explicitly published-only article, Look and settings reads. Article queries project only sitemap-relevant fields rather than full rich-text/media bodies. Eligibility excludes draft/release-version identities, missing/invalid/future publication dates, demo records, noindex documents and documents canonicalized elsewhere. Entries are deduplicated, and empty Blog/My Faves collections leave the sitemap. Saved Items, search/filter variants, Studio, APIs and thank-you remain excluded.

The sitemap's revalidation is explicitly 300 seconds, matching published content reads. A code-level regeneration test verifies current slug replacements rather than retaining old entries. The local production output contains the current live editorial slugs and excludes the retired `summer-fun` slug; all generated URLs were checked against the local production app. This does not update or purge the remote production deployment's cache.

Studio retains its existing noindex meta and `X-Robots-Tag: noindex, nofollow`. Removed the Studio robots.txt disallow so crawlers can actually see those directives. Studio authentication remains unchanged. API crawl restrictions remain. No new broad robots disallow prevents public noindex directives from being read.

### Structured-data foundation

Added small typed utilities and a shared escaped JSON-LD component, without a dependency. The site emits one stable Organization/WebSite graph on ordinary production pages. Article/BlogPosting references the same publisher, uses the visible editorial title/introduction/publication date and includes the actual featured image when available. Existing blog author information is preserved; review bylines/author enrichment remain Phase 3 work.

Existing breadcrumb navigation now uses the common typed BreadcrumbList builder; blog articles gain matching breadcrumb schema for their existing visible trail. All JSON-LD serialization escapes `<` so editorial text cannot close the script element. Demo reviews emit no Article data. No Product offer, rating, aggregate rating, pros/cons, FAQ or VideoObject was invented.

Organization/WebSite primarily provide semantic context. Article and BreadcrumbList may support relevant search presentations, subject to Google's requirements; no rich result is guaranteed. External Rich Results Test/Schema.org validator submissions remain a manual verification step before deployment. Local tests validate data shape, entity references, parsing and escaping, not Google's eligibility decision.

## Validation and evidence

- Added nine unit tests for environment/draft/site/document exclusions, actual Next metadata merge, preview HTTP-header configuration, canonical validation, social fallbacks, sitemap filtering/regeneration, pagination and structured data.
- Added six browser tests, run against development and a separately started local production build. Both runs passed all six, including an authorized local draft cookie. The cookie was generated by the matching local build and never sent to the public website or written to documentation.
- Production browser validation fetched every generated sitemap URL, confirmed status 200, checked self-canonical and absence of noindex, checked actual redirect/404 responses, compared social images, parsed JSON-LD and confirmed draft requests cannot change the published sitemap.
- [Local production sitemap](verification/seo-2026-11-30/phase2-sitemap.xml) and [robots output](verification/seo-2026-11-30/phase2-robots.txt) are verification artifacts, not replacements for the generated routes.

Full baseline comparison and final command results are recorded in [Phase 2 verification](verification/seo-2026-11-30/PHASE-2-CHECKS.md). The default Turbopack build retains the baseline machine process/port permission failure; the supported webpack build passed. Its route output preserves five-minute static revalidation rather than forcing every public page to render dynamically.

The first regression run exposed missing build-time environment substitutions in a browser fixture that renders ReviewArticle outside Next.js. Added the two Sanity public-variable substitutions to that fixture without weakening its UI/accessibility assertions. All 23 review-layout/lead-trigger checks passed on the targeted rerun. An unchanged signed-session unit test failed once because its test mutates the final Base64URL character to a fixed `X`; that can leave the decoded signature bytes unchanged. It passed on rerun. Production authentication code and that unrelated test were not modified.

The final complete browser run reported 95 passes and 20 failures: 19 match the baseline and one Look accessibility test caught an intermittent missing document title. That case passed in isolation; after an explicit title-readiness assertion before axe, it passed ten repeated runs. The complete suite was not rerun after that test-only change. See the verification record for the exact limits rather than treating the focused reruns as a green full suite.

## Remaining work and boundaries

- Decide the treatment of the two public placeholder reviews and confirm the linked Find's exact identity. New optional SEO fields do not alter existing CMS data by themselves.
- Phase 3 can improve approved homepage/archive/review/Look copy, visible author attribution and related-content links while preserving the current editorial design. Actual fit claims, methodology and media require owner evidence.
- Guide/category expansion remains Phase 4. No new public routes or competing taxonomy were introduced.
- GTM bootstrap, consent, environment-specific analytics and conversion events remain Phase 5; no claim of working GA4 or account configuration is made.
- Existing design/fixture baseline failures still prevent a clean full release sign-off. See the verification comparison; Phase 6 remains responsible for broader performance/release work.
- No field Core Web Vitals, Search Console indexing, keyword-volume, affiliate-account status or live rich-result eligibility was established by local checks.

Phase 2 is local and reviewable. Moving to Phase 3, changing production CMS content or deploying requires the separate approvals established in the brief.
