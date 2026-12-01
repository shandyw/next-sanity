# SEO Phase 4 — content architecture

December 1, 2026. Approved local implementation following [Phase 3](SEO-PHASE-3.md). No production CMS writes, deployment, new dependency or content migration was performed. The methodology article remains a local unconfirmed draft; the infrastructure is ready for owner-written content.

## Guides in the existing Blog

`blogPost` now supports Story, Fit Guide, Style Guide and Review Methodology. Existing `/blog` and `/blog/[slug]` URLs are retained; no competing guide document type or URL tree was introduced. The archive is titled Style & Fit Guides and continues to support legacy stories.

Guide articles use the existing typography and text hero, original rich text, optional actual media, document-specific author and publication date. Review-only product panels and empty media placeholders are omitted. Missing authors, photos and review conclusions are never synthesized. Internal rich-text links render as ordinary Next links; unsafe paths are rejected and existing affiliate guards remain in place.

New Studio templates start noindex. Public guide readiness requires a title, excerpt, written body and no obvious Lorem ipsum; methodology also requires explicit factual confirmation. Incomplete guides are excluded from public content reads and sitemaps, receive noindex metadata and omit article schema. Authenticated draft preview remains available. These checks are technical safeguards, not an originality score or a replacement for editorial review.

Header and footer promote Style Guides only when a published, ready, indexable, self-canonical guide exists. About links to a confirmed methodology guide under the same conditions. No empty guide collection is promoted.

## Optional clothing-category pages

Existing clothing categories gain an opt-in landing-page section: original introduction, written advice and optional SEO overrides. `/reviews/category/[slug]` is public only when enabled, with both written advice and at least one genuine published review in that exact category. Layout tests, demos, drafts, future/undated articles and noindex reviews cannot satisfy that evidence requirement. Unready public categories return 404; authenticated previews show an editorial notice and remain noindex.

Ready category pages reuse the existing hero, rich text and review cards, with up to 12 reviews, three relevant guides and three Looks. The archive link provides all filtered results. Visible reviews are reflected in CollectionPage/ItemList JSON-LD; this is semantic markup, not a promise of a Google rich result. Qualified categories appear in the Reviews archive and relevant guide pages. Existing filtered archive URLs retain their established indexing policy.

The sitemap reads published-only article/category data, applies guide/category readiness and canonical controls, and retains five-minute revalidation. Full editorial fields are now needed to evaluate those safeguards. No field-performance improvement is claimed.

## Related content and writing workflow

Reviews link to at most three guides selected by explicit review references or exact category relationships. Guides link to genuine related reviews, qualified category pages and at most three other category-related guides. Category Looks use actual Find/category relationships. Layout tests are excluded; similar product names do not establish a match. Links render on the server.

Use Guides & Blog Posts in Studio and choose the appropriate template. Write original advice with evidence and useful review links; select actual clothing categories and an existing author where appropriate. Keep drafts/noindex during review. For a category, enable its landing page only after writing original advice and completing relevant real reviews. Preview headings, source labels, media and internal links before requesting publication approval. No category was enabled or guide published by this implementation.

The [90-day calendar](SEO-90-DAY-CALENDAR.md), [keyword map](SEO-KEYWORD-MAP.md) and [content guidelines](SEO-CONTENT-GUIDELINES.md) remain the editorial plan; keyword demand is still unvalidated. The [methodology draft and owner review notes](content-drafts/how-i-review.review-notes.md) cover only established site context. Actual selection, testing, washing and correction practices still need owner input. Do not mark the methodology confirmed until its final claims are verified.

## Validation and next phase

See [Phase 4 checks](verification/seo-2026-12-01/PHASE-4-CHECKS.md) for exact results and baseline comparison. Local fixtures exercise the actual guide and category templates without writing CMS data. External schema validation, field Core Web Vitals and production indexing are not established by these checks.

Phase 5 requires approval before analytics/consent and conversion implementation begins. Google account configuration, production content changes and deployment remain separate actions.
