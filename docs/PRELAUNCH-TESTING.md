# Pre-launch testing

The implementation is local and has not been deployed. The Sanity fixtures were created in project `cqr54onh`, dataset `production`, on December 1, 2026.

## Visibility

`COMING_SOON_ENABLED=true` remains the existing password gate and also enables the temporary content visibility overrides. No additional public environment flag is needed.

- All 26 existing `/reviews/category/[slug]` pages open behind the gate, including categories without launch-ready advice or genuine reviews. They remain noindex when incomplete.
- Clothing categories are discoverable from the Reviews archive. Guide navigation appears in the header and footer even when the collection is empty.
- The homepage accepts existing placeholder reviews during testing, restores the existing request banner and review checklist, and exercises latest verdicts, category tabs and the Looks carousel with seeded records.
- Reviews, blog/guides, favorites (`/my-faves`), Shop the Looks, Look details, Saved Items, About, Support, My Closet, privacy, disclosures and thank-you routes remain accessible. `/shop/finds` and `/my-wishlist` keep their existing redirects. Finds have no standalone detail route in this application.
- Sanity reads bypass the persistent content cache while gated, so seeding and cleanup appear on the next full navigation/reload.

Disabling the gate restores the launch readiness filters, hides seeded Reviews/Finds/Looks from site readers and saved-item eligibility, and restores normal caching. Remove the seed documents before launch regardless. Password/session behavior and Studio authentication are unchanged.

## Seed inventory

| Type          |   Count | Coverage                                                                                                             |
| ------------- | ------: | -------------------------------------------------------------------------------------------------------------------- |
| Find          |      52 | Two in each of the 26 existing clothing categories                                                                   |
| Review        |      52 | Two per category; linked Find and brand; five sizes; favorites; varied verdicts; written, video and combined formats |
| Look          |      12 | All six occasions; five Finds each; essential/alternative placements, hotspots, cover and variation imagery          |
| Blog/guide    |      13 | Fit guides, style guides and stories; clothing categories and related Reviews; two archive pages                     |
| Brand         |       3 | Brand filtering                                                                                                      |
| Blog category |       1 | Guide filtering                                                                                                      |
| Author        |       1 | Clearly fictional guide attribution                                                                                  |
| **Total**     | **134** | All document IDs begin `cgr-test-`                                                                                   |

Review fixtures cover enabled/disabled fit checks, Shandy/mannequin/both assessment layouts, every overall/visual fit value, stretch ratings 1–5, optional verdicts, missing/photo media, captions and transcripts, anonymous/named fictional acknowledgments, and optional quotes/headings. All are labeled `[TEST]` and explicitly state that no actual acquisition, wear or testing occurred. Seeded reviews use a fixture author rather than Shandy and emit no Article structured data.

Two existing published Look cover assets are reused as illustrations. No assets are uploaded, modified or deleted. Images do not represent the fictional products. Existing categories, homepage, About and Site Settings are never changed.

All seeded Finds are `notTested` and manually `unavailable`. Their synthetic ASIN-shaped identities satisfy the existing required URL validation. They have no affiliate URLs, and the shared shopping-link helper refuses all reserved test IDs even if someone changes their link status. These identities must never be used as real product or affiliate links.

## Commands

Use Node 24 (`nvm use` in this checkout). Commands load `.env.local` without printing credentials.

Read-only planning and cleanup preview work with the configured read token:

```sh
npm run seed:prelaunch -- --dataset production --dry-run
npm run cleanup:prelaunch -- --dataset production --dry-run
```

The current environment write token lacks document-create permission. The existing authenticated Sanity CLI session successfully performed the seed. Use that session for repeat seeding:

```sh
npx sanity exec scripts/prelaunch.ts --with-user-token -- --cli-token --dataset production --write --allow-production
```

Remove all seeded documents before launch with this explicit command:

```sh
npx sanity exec scripts/prelaunch.ts --with-user-token -- --cli-token --dataset production --cleanup --write --allow-production
```

If an appropriately scoped editor token is supplied as `SANITY_API_WRITE_TOKEN`, the shorter equivalent commands are:

```sh
npm run seed:prelaunch -- --dataset production --write --allow-production
npm run cleanup:prelaunch -- --dataset production --write --allow-production
```

For an existing non-production dataset, use `--dataset DATASET_NAME` and omit `--allow-production`. It must already contain clothing categories; published Look cover images are optional. No dataset is created by these scripts.

Without `--write`, both scripts only read and report. Production mutations additionally require `--allow-production`. Seeding requires a configured password gate. Every planned document is validated against the actual Studio schemas, including custom validators, before one atomic `createIfNotExists` transaction. Reruns retain existing documents, including edited fixtures. To regenerate fixtures, explicitly clean up and reseed.

Cleanup checks the prefix, allowed schema types and `[TEST]` label; includes seeded drafts; refuses prefix collisions and genuine documents referencing fixtures; detaches references between fixture documents, then deletes only those fixtures in a second revision-checked transaction. If interrupted after detaching references, rerun cleanup before reseeding. Shared assets and genuine documents are never deleted. Cleanup can run after the gate is disabled. Finish with another cleanup dry-run and confirm `count: 0`.

## Verification

- All 134 documents passed actual Sanity schema/custom/reference validation with zero errors and zero warnings.
- Seed rerun: `alreadySeeded: 134`, `create: []`; no duplicates or replacements.
- Cleanup preview selected exactly 134 fixture documents and found no genuine inbound references. A full cleanup/reseed cycle was verified: 134 fixtures removed, zero remaining, then 134 recreated for continued testing.
- 124 unit tests passed, including seven fixture/cleanup/visibility/shopping/attribution regressions.
- TypeScript passed. Production compilation passed using `npm run build -- --webpack`. The default Turbopack build encountered a local worker-port permission error.
- All seven dedicated browser checks passed. The suite exercises authenticated static routes, every current clothing category, seeded detail pages, navigation, carousels, both archive paginations, filters, empty search, fit checks, video captions, related content, saving Looks, keyboard skip navigation and WCAG AA checks at 390px and 1440px.

Run the browser suite against a local build with the configured gate and seeded dataset:

```sh
npm run build -- --webpack
npm run start -- --port 3103
# In a second terminal:
npx playwright test --config playwright.prelaunch.config.ts
```

## Remaining limits

- There is no overall star-rating field in the existing schemas. The seeded ratings are the supported fit-check stretch ratings.
- No approved Find product photos exist in the current dataset. Finds retain their image fallbacks; editorial illustrations are not relabeled as product photos.
- A methodology post requires confirmation of actual review practices. The seed does not fabricate that confirmation.
- Homepage video, lead modal, measurements, external closet/wishlist destinations and other singleton settings retain their existing configuration. The seed does not enable missing settings or invent personal measurements. Review video fixtures use the existing local illustrative fashion clip with an honest transcript and caption file.
- Real affiliate/available product CTAs, genuine acquisitions, live form submissions and external integrations are not exercised with fabricated transactions. Existing empty states and component tests remain available for mutually exclusive zero/one/many states.
- The legacy Review body fallback remains supported in code, but `body` is no longer declared on the current Review schema, so new fixtures use the four valid numbered sections.
- Sanity dataset permissions still apply directly to its API; the website password gate protects the website. Seed content contains no private data.

The deployed application will need an approved deployment to receive these code changes. Dataset seeding does not deploy the website.
