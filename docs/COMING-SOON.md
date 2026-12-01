# Coming Soon gate

The gate reuses the site's wordmark, local fonts, editorial typography, color tokens, and primary CTA. `/coming-soon` sits outside `(site)`, so it renders without navigation, footer, dialogs, or the lead modal. The password form reserves its error space and keeps its button label fixed during authentication.

## Files and architecture

- `proxy.ts`: default-deny protection for public pages, RSC requests, unknown routes, and public APIs. HTML GET/HEAD requests redirect to the gate; API requests and unauthenticated writes receive 401. Only known asset paths and exact audited auth/Studio/cron routes are exempt. A filename extension is not an exemption.
- `lib/coming-soon.ts`: server-side password comparison, HMAC sessions, redirect validation, cookie policy, private response headers, and a bounded login limiter.
- `app/api/coming-soon/login/route.ts`: same-origin JSON POST, bounded request body, rate limit, password validation, signed HTTP-only cookie, and sanitized destination. The client performs a full navigation to that destination after success.
- `app/api/coming-soon/preview/route.ts`: asks Next.js `draftMode()` to validate the existing draft cookie before issuing a signed preview pass bound to that cookie. It cannot be used by supplying a preview query parameter or an arbitrary cookie in production. Exiting draft mode removes the underlying credential, so the preview pass no longer grants access.
- `app/coming-soon/page.tsx`, `components/ComingSoonForm.tsx`, `components/Wordmark.tsx`, `app/globals.css`: standalone accessible gate and shared branding. `components/Header.tsx` uses the extracted wordmark.
- `app/layout.tsx`, `app/(site)/layout.tsx`, `lib/seo.ts`: enabled-mode metadata and request-time rendering. The proxy adds `noindex, nofollow` and private/no-store headers even on authenticated responses. Enabled-mode robots stays crawlable so crawlers can read noindex; sitemap returns an empty XML urlset without fetching content. Disabled mode delegates to the existing metadata routes unchanged.
- `next.config.ts`, `.gitignore`, `tsconfig.playwright.json`, `playwright.coming-soon.config.ts`: isolated production build directories and TypeScript configuration for enabled/disabled integration tests.
- `.env.example`: blank server-only configuration; `.env.local` contains the requested local password and a randomly generated signing secret and remains ignored.
- `tests/coming-soon.test.ts`, `tests/gate-browser/coming-soon.spec.ts`: unit and production-browser coverage. Existing content-architecture browser fixtures explicitly define the disabled gate flag; existing SEO preview tests support the isolated build directory through `PLAYWRIGHT_DIST_DIR`.

## Configuration

All three variables are server-only; never prefix them with `NEXT_PUBLIC_` or put them in `next.config.ts`'s `env` object.

| Variable | Value |
| --- | --- |
| `COMING_SOON_ENABLED` | Exactly `true` enables protection; `false` or unset preserves public behavior. |
| `COMING_SOON_PASSWORD` | Shared access password, stored only in secret environment configuration. |
| `COMING_SOON_SESSION_SECRET` | Random secret of at least 32 characters. Generate with `openssl rand -hex 32`. |

The gate is enabled locally. Restart the dev server after changing environment values. Missing/short secret or missing password fails closed: login returns 503 and no session is accepted. The implementation adds no packages and changes no Sanity content or schemas.

## Security and operational limits

Sessions last 24 hours, use HMAC-SHA256, and contain only a signed purpose and expiry. Password comparison uses fixed-length SHA256 digests and `timingSafeEqual`. Changing either secret or password invalidates all existing passes. Cookies are HTTP-only, host-only, path `/`, SameSite=Lax, and Secure in production. Local HTTP development omits Secure. Preview passes use SameSite=None/Secure in production and partitioning for cross-site Studio iframes, following the existing Sanity preview cookie policy; they also require the bound Next draft cookie on every request.

The login limiter permits five attempts per 15-minute window per IP per server instance. On Vercel it uses the platform-overwritten `x-vercel-forwarded-for`; other hosting uses one shared bucket rather than trusting spoofable forwarding headers. The map is bounded and fails closed when full. **It resets on cold starts and is not shared across instances. Before enabling publicly on Vercel, configure a Firewall rate-limit rule for POST requests with path exactly `/api/coming-soon/login`, grouped by source IP, at five attempts per 15 minutes (or the closest stricter supported interval).** This supplies distributed enforcement without an application dependency. Check availability/pricing for your plan. See [Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).

Studio still requires its Sanity account, Studio image generation retains its existing bearer-token/editor checks, and the cron endpoint retains its existing secret. The draft-enable endpoint retains Sanity's preview-secret validation. Tests validate the preview bridge with Next's build-generated cookie; a real Sanity login/Presentation round trip requires your configured project and editor account. Next development mode intentionally relaxes draft-cookie validation; use a production build for security verification and do not expose `next dev` publicly.

Static assets remain publicly accessible as requested. This gate protects the Next.js application, not public Sanity API/CDN content or previously downloaded assets. It adds no CMS authorization. No application/session secret is sent to the browser bundle or committed.

## Vercel enable / disable

1. In the project's Settings → Environment Variables, select the intended environment (Production and/or Preview). Add `COMING_SOON_PASSWORD` and a generated `COMING_SOON_SESSION_SECRET` as sensitive values. Add `COMING_SOON_ENABLED=true`. Do not reuse the documented browser/unit test fixtures as credentials.
2. Configure the Firewall rule described above before opening the gate publicly. No firewall or environment changes were made by this implementation.
3. Redeploy with the new variables. Environment changes apply to new deployments; metadata and static output must be rebuilt. See [Vercel environment variables](https://vercel.com/docs/environment-variables).
4. In a private browser window, verify home/interior redirects, API 401s, login/return URL, no-store/noindex headers, and your actual Sanity Presentation preview. Check `robots.txt` has no sitemap advertisement and `sitemap.xml` has no URLs.
5. To disable, set `COMING_SOON_ENABLED=false` for the same environment and redeploy. No code changes are required. Existing metadata/robots/sitemap behavior resumes, subject to the site's existing `SEO_NOINDEX`, `SITE_URL`, and environment rules. Do not roll back to an older ungated deployment while protection is intended.

## Verification commands

Use Node 24, as required by `package.json`:

```sh
npm test
npm run typecheck
npx playwright test --config playwright.coming-soon.config.ts
```

The gate configuration builds and starts two isolated **production** servers on ports 3101/3102 with public test fixtures and no live Sanity connection, then shuts them down. It tests routing, APIs, correct/incorrect login, expiry/tampering, persistence, redirects, rate limiting, disabled production SEO/chrome, mobile widths, keyboard controls, WCAG AA checks, stable layout during authentication, Studio auth exceptions, and authenticated/forged preview cookies.

Run existing browser tests against an ungated dev server with the fixtures expected by those tests, for example `COMING_SOON_ENABLED=false ENABLE_DEMO_CONTENT=true npm run dev`. The existing browser suite uses `PLAYWRIGHT_BASE_URL` or port 3000 and does not start its own server.

## Results (December 1, 2026)

- Node 24.13.0: all 117 unit tests passed; TypeScript check and focused ESLint check passed.
- Both enabled/disabled production builds succeeded; all nine gate Playwright tests passed. WCAG AA scans passed at 320, 390, and 1440px; desktop/mobile screenshots were visually inspected. Authentication errors left the submit button's bounding box unchanged.
- All 22 targeted existing browser checks passed after updating the content fixture flag and using the matching isolated preview manifest: content architecture, SEO (including authenticated preview), mobile navigation, core routes, keyboard/dialog behavior, and accessibility.
- The full existing browser suite initially recorded 98 passes and 24 failures. Three content-architecture fixture failures and one mismatched preview-manifest failure were corrected and passed in the targeted rerun. The other 20 failing checks are outside this gate's scope: six curtain/homepage checks, four editorial logo checks, two ambiguous email-control selectors, two mobile hero-order checks, one homepage carousel check, one mobile occasion-filter check, one review-without-JavaScript check, and three shared-hero checks. The curtain instruction was also checked with the original `HEAD` stylesheet: it is `display:none` both before and after the gate CSS. The editorial tests expect a logo image that was already commented out in the starting Header. No blanket claim is made that the existing suite is green.
- No deployment, Sanity schema/content change, provider submission, or dependency installation was performed. The requested local password is only in ignored environment configuration; the production test fixtures use unrelated dummy values.
