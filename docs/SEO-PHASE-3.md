# SEO Phase 3 — existing page optimization

December 1, 2026. Approved local implementation. Builds on [Phase 2](SEO-PHASE-2.md) and the [roadmap](SEO-IMPLEMENTATION-ROADMAP.md). No production CMS edits, Google account changes, new dependencies, new public routes or deployment were performed.

## What changed

### Copy and search intent

The homepage preserves its approved headline, composition, fonts, images and primary CTA. Its eyebrow now explicitly says “Honest plus-size fashion reviews.” The default supporting copy explains the size 16–18 perspective, fit notes and Amazon Finds; an existing CMS-written introduction still takes precedence. The Looks section describes plus-size outfit inspiration.

Reviews metadata now targets “Plus-Size Clothing Reviews,” while retaining the on-page editorial heading and pagination behavior. Shop metadata targets “Plus-Size Outfit Ideas”; the visible heading remains “Shop the Looks.” Individual Look metadata adds plus-size outfit-inspiration context when the title does not already contain it. Explicit CMS SEO titles still win. A visible Look eyebrow and concise contextual copy distinguish styling inspiration from personal try-ons and mannequin demonstrations. Existing AI-image/source disclosures remain intact.

The About page now links to the existing review/affiliate disclosures from its author context. No new methodology, acquisition, wear-test, age, body-shape or credential claims were invented. No separate methodology/guide/category route was created; those belong to Phase 4.

### Honest layout-preview handling

The owner confirmed that the “Test Review–Tan Sweater” document is only a layout test. Its CMS relationship to the striped-tank Find was preserved; it is not treated as verified product-review evidence.

A small shared check detects obvious `Lorem ipsum` placeholder copy in excerpts, body and review sections. Placeholder records remain accessible through existing archive/detail routes, with a visible layout-preview notice and neutral sample-size/video wording. They receive no real-author attribution or Article schema, no primary purchase/save recommendation, no acquisition/testing claims from the template, and no displayed fit-check widget. Their sample body/photographs remain available for layout inspection.

The homepage omits these placeholder records from its latest-verdict feed and category counts, using the existing coming-soon state when no genuine copy is available. Archive preview cards are explicitly labelled. Automatic related-content recommendations exclude them too. This is a content safeguard, not an SEO score or a word-count threshold; it does not certify the truth/completeness of other articles.

The CMS publication state and `seo.noindex` fields were not changed. In particular, this local presentation safeguard is **not** a production unpublish/noindex operation: live content and search indexation remain unchanged until separately approved content actions/deployment. The placeholder routes can still appear in the sitemap under their existing published/indexable CMS settings. Before launch, decide their publication/indexing treatment using the Phase 2 controls.

### Review attribution and metadata fallbacks

Non-demo, non-placeholder reviews show “Written by Shandy,” linked to the existing About page. This follows the site's verified single-owner Review model, which deliberately has no per-review author field. The same name and About URL appear in Article JSON-LD. Blog authors remain document-specific; missing blog authors are not invented. Neither demos nor obvious placeholders are attributed to the real reviewer.

Editorial titles are preserved. Only a missing/blank review title falls back to the linked Find's existing short title/listing title, then a generic label. This does not rewrite existing test titles or infer a product match from similar wording. Metadata descriptions prefer the real excerpt/description/verdict and otherwise provide neutral context; no true-to-size verdict, rating, comfort, stretch or quality conclusion is synthesized. Headings, review cards, metadata, breadcrumbs and Article schema share the title fallback.

The existing top verdict, primary Amazon CTA, near-link disclosure, fit-check fields, original publication date and acquisition handling are preserved for genuine reviews. No arbitrary “updated” date was added to imply editorial work that did not happen.

### Internal links

Review category names now link to the existing category-filtered Reviews archive, retaining its noindex/clean-canonical policy. There is no competing category architecture.

Related reviews use existing editorial selections when available, then exact shared Find references, then shared clothing-category references. At most three recommendations appear. Drafts, release versions, future/undated content, noindex records, demos, placeholders, self-links and duplicates are excluded. Similar product titles alone never establish a match.

Reviews can link to up to three published Looks containing the exact associated Find. Look pages can show up to three matching reviews using the existing review-card grid. The copy describes these as editorial relationships, not evidence that every Look item has been personally worn. No reviewed-product label, numeric score or Review/Product schema is applied to an untested Find.

These relationships are rendered on the server with ordinary crawlable anchors. Existing content readers and request memoization are reused; there is no new browser data-fetching layer or dependency. Placeholder detail pages avoid fetching recommendation collections they will not show.

### Media and accessibility

Size/video wording now respects the experience source: “Size worn” and “Watch me try it on” require explicit personal experience (or the existing legacy flag when there is no explicit status). Mannequin records say “Size shown” and “Watch the mannequin demonstration.” Curated/unspecified records stay neutral. Explicit curated/mannequin status takes precedence over a conflicting legacy flag. Demos/placeholders use sample wording.

Videos and YouTube embeds receive content-specific accessible titles. YouTube embeds load lazily; native video retains controls and metadata-only preload. Existing transcripts and captions are reused. Runtime caption paths now enforce the same same-origin `.vtt` restriction as the CMS schema; missing/unsafe captions are not presented as working tracks. No captions, transcripts, posters or fit images were fabricated.

No CSS, color token, typeface or image source was replaced. Existing image alt text, dimensions, responsive-image handling and crop/hotspot behavior were preserved; their editorial accuracy still requires the owner's actual media review.

## Validation

| Check                             | Result                                                                                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit suite                        | **104 passed**, including six editorial/relationship tests and two media-accessibility tests added in this phase                                      |
| Type checking                     | Passed                                                                                                                                                |
| Lint                              | 0 errors; the same two unused-variable warnings in Footer/RequestBanner                                                                               |
| Full final Playwright suite       | **99 passed, 19 failed**; the failed test names exactly match the original baseline, with no new failure                                              |
| Local production SEO/layout suite | **7 passed**, no skips; includes sitemap URL validation, canonical/robots checks, draft-preview exclusions and the server-rendered layout-test notice |
| Production compilation            | Supported webpack build passed; default Turbopack retains the documented process/port permission failure                                              |

New browser fixtures cover matching byline/schema, real category/review/Look anchors, placeholder recommendation suppression, mannequin/curated video labels and demo attribution. A JavaScript-disabled route check confirms the owner-identified layout test is labelled and lacks real-review Article/author/purchase claims in server-rendered output. Existing review-layout, save, affiliate, mobile and accessibility assertions remain active. Fixtures now explicitly declare the intended personal-testing mode and assert the new contextual accessible video name.

Baseline failures remain the curtain/hero expectations, old logo selectors, ambiguous email selectors, mobile hero ordering, carousel-name expectation, missing Look-filter navigation and shared-hero expectations recorded in [the original baseline](verification/seo-2026-11-30/BASELINE.md). This is not a green full release sign-off or a claim of complete WCAG conformance. Generated tracked test screenshots were restored to their starting versions; no reference-image update is included.

See [Phase 3 verification](verification/seo-2026-12-01/PHASE-3-CHECKS.md) and the machine-readable comparison alongside it. No live Google indexing, rankings, keyword metrics, external rich-result eligibility or field Core Web Vitals were measured by these local tests.

## Handoff

The public content still needs original completed reviews, actual media and owner-confirmed product/testing details. These template and link improvements become fully useful as that content is written; they do not manufacture topical authority from layout tests.

Phase 4 can reuse the existing Blog model for guides, consider evidence-backed category landing pages and prepare methodology content from verified practices. It requires the next phase approval. Analytics/consent remains Phase 5, and production deployment remains a separate action.
