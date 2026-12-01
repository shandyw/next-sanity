# Phase 1 audit baseline

November 30, 2026. Local source baseline `7c27550`; Node 24.13.0. Application code and existing tests were not changed. Commands used the installed dependencies. Tests ran locally against `next dev`, not against production.

| Check | Result |
| --- | --- |
| `npm test` | 87 passed, 0 failed |
| `npm run lint` | 0 errors; 2 warnings: unused `demo` in Footer and unused ArrowIcon in RequestBanner |
| `npm run typecheck` | Passed |
| `npm run build` | Failed: Turbopack process/port permission error while evaluating PostCSS; same failure on retry outside requested sandbox. Not a verified source-code defect. |
| `npx next build --webpack` | Passed compilation, TypeScript, page generation and trace collection; sitemap output shows 5-minute revalidation |
| `npm run test:browser` | 109 tests: 90 passed, 19 failed, approximately 3 minutes |

The shell defaults to Node 16; checks explicitly selected the project's Node 24 runtime. An initial lint invocation in the preceding script-insertion task failed on Node 16, then passed on Node 24. Do not confuse that old invocation with this audit's full lint baseline. A malformed machine-local extra certificate path also emitted warnings; credential values were not inspected or printed.

## Browser failures to triage before release

These are unchanged-baseline failures. Some reflect assertion/fixture assumptions and some may reflect UI behavior; no repair or definitive root-cause diagnosis was attempted in audit scope.

| Test file / cases | Count | Observed failed assertion |
| --- | --- | --- |
| curtain-reveal: alignment/control at 1440, 390, 320 | 3 | “Pull to reveal” exists but hidden |
| curtain-reveal: intro tug and interaction cancellation | 1 | Same hidden instruction |
| curtain-reveal: intro completion/rerender | 1 | Same hidden instruction |
| curtain-reveal: home vs interior hero | 1 | Expected one editorial collage, got zero |
| editorial-design: 1440, 768, 390, 320 | 4 | Expected wordmark icon selector not found |
| email-feedback: 1440, 390 | 2 | Strict locator resolves to two `.email-control` elements |
| hero-mobile-order: 320, 390 | 2 | About-page photo/copy ordering coordinates differ from expectation |
| home-looks-carousel | 1 | Expected link accessible name with arrow not found |
| phase2b: Shop/Vinted desktop/mobile | 1 | Expected occasion filter navigation not found |
| shared-hero: 1440, 390, 320 | 3 | Expected two shared hero photos, got zero |

Passing checks include core route desktop/mobile axe coverage at 1440 and 390, filter state/navigation, Studio noindex and fail-closed draft enablement, breadcrumb fixtures, the consent/GPC outbound-adapter fixture, and saved-item behavior. This does not prove full WCAG conformance, correct production GA4 receipt, or authenticated draft noindex behavior.

Existing Playwright tests rewrote two tracked review-preview screenshots. They were restored byte-for-byte from the clean starting commit after the run. Generated ignored test results/traces remain local; no source or reference screenshot change is part of the audit.

## Installed Next.js noindex inheritance reproduction

Called installed `next/dist/lib/metadata/resolve-metadata` → `accumulateMetadata` with a layout robots object and two leaf variants, under Node 24 with the react-server condition:

```text
parent: robots { index: false, follow: false }
leaf with own robots: undefined -> resolved robots: null
leaf omitting robots key       -> resolved robots: noindex, nofollow
```

`lib/seo.ts` creates the former shape for ordinary pages, while the site layout owns draft noindex. This verifies the merge behavior and code risk. An actual authorized draft request and platform preview host must still be tested after the proposed fix. No production draft cookie was created or content changed.

## Public HTTP sample

See [production-audit.json](production-audit.json). Data is unauthenticated rendered HTML, not JavaScript-executed DOM, account configuration or Google's index. Robots.txt and sitemap XML were parsed. JSON-LD blocks parsed as JSON; no external rich-result/Schema.org validator submission was made. No broken href destination was found among the sampled internally linked pages; the sitemap-only retired Look returned 404. Unsampled/external destinations and fragment target completeness remain unverified.

Default URL normalization samples: HTTP → HTTPS and www → apex 308; `/reviews/` → `/reviews` 308; `/reviews/index.html` → `/reviews` 308; `/shop/finds` → `/shop` 307; `/my-wishlist` → `/support` 307. The nonexistent review sample returned an actual 404 with noindex.

No Lighthouse report, real-user CWV distribution, backlinks, keyword volumes, GA4 DebugView, GTM account or Search Console index report was accessed. No deployment readiness claim is made while baseline browser failures remain.
