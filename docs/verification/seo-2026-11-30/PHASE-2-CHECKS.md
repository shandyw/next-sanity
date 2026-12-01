# SEO Phase 2 verification

November 30, 2026. Local checks only; no deployment or production CMS edits. [Implementation report](../../SEO-PHASE-2.md), [unchanged Phase 1 baseline](BASELINE.md).

| Command / context | Result |
| --- | --- |
| `npm test`, Node 24.13.0 | Final run: 96 passed, 0 failed (87 existing + 9 SEO tests) |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors, same 2 baseline warnings (Footer's unused demo, RequestBanner's unused ArrowIcon) |
| `npm run build` | Same baseline Turbopack process/port permission failure |
| `npx next build --webpack` | Passed compilation, TypeScript, static generation and tracing |
| New SEO Playwright suite against `next dev` | 6 passed, 0 failed, no skips |
| New SEO Playwright suite against local `next start -p 3100` | 6 passed, 0 failed, no skips |
| Review-layout + lead-trigger targeted regression after fixture correction | 23 passed, 0 failed |
| Final full Playwright regression | 95 passed, 20 failed; 19 match the baseline, one intermittent document-title failure investigated below |
| Look accessibility check after explicit title readiness assertion | 10 repeated runs passed |

The unit run before the final pass had one intermittent existing signed-session assertion failure. That test replaces the signature's final Base64URL character with a fixed X, which can preserve the decoded signature bytes. No production authentication or unrelated unit-test code was changed. The final full unit rerun passed all 96 tests; do not interpret the rerun as repairing that flake.

The first full browser attempt had a review-fixture ReferenceError because server-side image helpers were bundled directly into a browser without Next's `NEXT_PUBLIC_*` substitutions. The fixture now explicitly substitutes the two missing Sanity public variables, with the actual UI assertions unchanged. It also had one transient lead-trigger timing failure that passed on the targeted rerun. Final regression results supersede that intermediate run.

## Production-shaped output

The local production sitemap contains **13** unique URLs. The SEO browser test fetched every URL through the local production app, checked actual status 200, verified matching canonical URL and absence of noindex, and excluded private/utility/filter routes. The two current reviews and two current Looks are present; the obsolete summer-fun Look and empty Blog archive are absent. Local output is saved in [phase2-sitemap.xml](phase2-sitemap.xml) and [phase2-robots.txt](phase2-robots.txt). It does not prove the remote deployment or Google's index has changed.

The six browser checks also verified unique main-page title/description pairs, filtered noindex/clean canonicals, tracking-parameter canonicals, normalized pagination redirects, actual 404/noindex, matching Look social images and parseable JSON-LD. Development served HTTP noindex; production pages intended for indexation did not. A local build-generated authorized draft cookie preserved `noindex, nofollow` at homepage/About/Reviews/Shop and left the sitemap identical to the published request. No cookie value or draft content is saved here.

Unit tests cover actual installed Next.js metadata merging, Vercel preview header configuration, canonical exception safety, all content-type sitemap eligibility, date/draft/noindex/demo/canonical exclusions, slug regeneration, pagination and stable schema references/escaping. Sitewide exclusion yields an empty sitemap. No fake reviews, ratings or offers were created to exercise these tests.

No external Google/Schema.org validation, authenticated Google account work, CrUX/Lighthouse measurement or production deployment was performed. Those remain explicit release/owner checks. Preserved static routes continue to show five-minute revalidation in the production build output.

## Final browser comparison

The complete final run contained 115 tests (109 existing + 6 SEO): **95 passed and 20 failed**. Comparing failed test names to the Phase 1 log found the same 19 baseline failures plus the existing “a published Look can be opened, saved, and revisited” case. No baseline failure disappeared or was weakened.

The additional Look case reported axe's `document-title` rule once. Its trace contained the correct Look title, and the unchanged case immediately passed in isolation. App Router can stream metadata after the visible content becomes interactive; the test now explicitly asserts a nonempty document title before running axe, rather than measuring an unsettled document. The same full shopping/save/accessibility journey then passed **10 repeated runs**. No page code or axe rule was disabled for that adjustment. The full suite was not rerun after this final test-readiness change; the 95/20 count above remains the actual complete-run result.

Baseline failures remain the curtain instructions/collage expectations, old logo selectors, ambiguous email fixture selectors, mobile hero ordering, carousel accessible-name expectation, missing Look-filter navigation and shared-hero photo expectations documented in [BASELINE.md](BASELINE.md). They remain release work; this phase does not claim an entirely green browser suite or complete WCAG conformance.
