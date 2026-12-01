# Phase 4 local verification

December 1, 2026. Node 24.13.0, installed Next.js 16.3.8. [Implementation and authoring handoff](../../SEO-PHASE-4.md). [Machine-readable result and failure comparison](phase4-test-summary.json).

| Check | Result |
| --- | --- |
| `npm test` | 110 passed, including six content-architecture tests |
| `npm run typecheck` | Passed |
| `npm run lint` | No errors; two existing unused-variable warnings in Footer and RequestBanner |
| Full development Playwright suite | 103 passed, 19 failed; exact same 19 baseline cases, no additional failures |
| Final production build | `npm run build -- --webpack` passed |
| Production browser smoke suite | 11 passed, zero failed/skipped |
| `git diff --check` | Passed |

The baseline comparison uses the failure names in [Phase 2 evidence](../seo-2026-11-30/phase2-test-summary.json), also observed in Phase 3. They concern curtain/hero expectations, old logo selectors, ambiguous email selectors, mobile hero ordering, carousel naming, missing Look-filter navigation and shared-hero expectations. This remains a failing full release suite; no baseline assertion was disabled to obtain these results. Generated tracked review-preview screenshots were restored to their starting versions.

Production smoke command, against the local server on port 3100:

```sh
PLAYWRIGHT_BASE_URL=http://localhost:3100 SEO_EXPECT_INDEXABLE=true SEO_TEST_BUILD=true npm run test:browser -- tests/browser/seo.spec.ts tests/browser/editorial-seo.spec.ts tests/browser/content-architecture.spec.ts
```

The four new browser cases render the actual guide/category components with read-only fixtures, verify internal anchors and matching schema, exercise empty category 404/noindex and authenticated incomplete preview, and check positive guide navigation at 1440, 1280, 1024, 390 and 320 pixels plus keyboard focus. Existing SEO smoke checks verify actual production HTML, canonical/robots behavior, sitemap accessibility, missing routes and authenticated draft isolation. Fixture checks do not constitute live publication of a guide/category.

New unit coverage exercises guide/methodology readiness, category evidence, explicit relationships, sitemap eligibility, safe internal-link rendering and the actual public/draft content reader with mocked CMS responses. Legacy null category fields are supported. No tests write to the production CMS.

Webpack is a supported build alternative. Default Turbopack previously failed in this environment because PostCSS workers could not create/bind a process/port; it was not retried in Phase 4. The final webpack build includes the last source changes. No new dependency was installed.

The work does not establish field Core Web Vitals, rankings, keyword demand, external rich-result eligibility or complete WCAG conformance. External schema validation and broader release remediation remain in Phase 6. No deployment, Google account change, CMS import or content publication occurred.
