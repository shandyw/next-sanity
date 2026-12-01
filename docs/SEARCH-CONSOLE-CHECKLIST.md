# Search Console and GA4 manual configuration checklist

November 30, 2026. **Not completed or verified in external accounts.** These steps require owner/account access and are separate from local implementation. [Analytics findings and contract](ANALYTICS-EVENTS.md).

- [ ] Confirm Google Search Console owner and add/verify a Domain property for `curvygirlreviews.com` using the offered DNS TXT record. Check all variants consolidate to HTTPS non-www; production HTTP/www/trailing-slash samples returned 308.
- [ ] Confirm production domain in Vercel and `SITE_URL`. Verify preview-deployment authentication and X-Robots-Tag policy; do not remove protection to make an audit tool work.
- [ ] Resolve test review content and sitemap inconsistencies before requesting indexing. Submit `https://curvygirlreviews.com/sitemap.xml`, check fetch/read status and compare submitted URLs to intended live content.
- [ ] Inspect homepage, review archive, one completed authentic review, Shop, one substantial Look, About and closet. Compare Google-selected/user-declared canonical and crawl/index directives. Use live inspection after approved deployment.
- [ ] Check Saved Items, thank-you, search/filter URLs, drafts, Studio and preview exclusions. Do not block crawl of public noindex pages. For already indexed sensitive/admin material, assess removal separately; robots.txt alone does not remove it.
- [ ] Review indexing reasons, 404/redirect reports, enhancements, manual actions and security issues. Investigate old slugs individually; do not redirect unrelated retired products to home.
- [ ] Validate representative Article and BreadcrumbList with Rich Results Test and Schema.org validator. Only assess Product review/video enhancements when required real data and a suitable visible experience exist. Record date/URL/results; eligibility does not guarantee a rich result.
- [ ] Confirm GTM container ownership, published version, GA4 Google tag and measurement destination. Correct bootstrap and consent setup before treating analytics as reliable. Confirm container has no duplicate or obsolete tags.
- [ ] Link the correct GA4 property and Search Console property when permissions allow. Do not claim linkage based on a script ID alone.
- [ ] Use Tag Assistant and GA4 DebugView to verify approved/denied/withdrawn consent, one initial pageview and one per client navigation. Test without sending form PII; inspect actual network payloads.
- [ ] Configure GA4 key events deliberately: provider-accepted newsletter `sign_up`, accepted request `generate_lead`, optionally outbound merchant interest. Never label affiliate_click as a sale. Do not count generic click and merchant-specific click twice.
- [ ] Register event-scoped custom dimensions where useful (content_type, clothing_category, cta_placement, destination_merchant, experience). Avoid high-cardinality content/product IDs as custom dimensions unless needed for a defined report; preserve raw event data appropriately.
- [ ] Configure internal/developer traffic filters in testing mode first. Verify known traffic is correctly classified before excluding it permanently.
- [ ] Review enhanced measurement: prevent duplicated outbound/video/search/pageview events and prevent query terms/PII from being captured unintentionally. Review URL/query redaction and form interaction collection.
- [ ] Confirm MailerLite double opt-in and acceptance semantics separately. A provider-accepted API response does not necessarily prove an opted-in subscriber. No provider configuration was changed here.
- [ ] Monitor Core Web Vitals and real-user p75 LCP/INP/CLS by mobile/desktop. Use lab Lighthouse/network traces for diagnosis; do not report lab scores as field results. Low-traffic pages may lack field data.
- [ ] Establish baseline exports for qualified nonbrand queries, landing pages, organic engaged sessions, outbound merchant actions and accepted leads. Revisit monthly and annotate deployment/content changes. Amazon commission reporting remains a separate system.

Official references: [Search Console verification](https://support.google.com/webmasters/answer/9008080), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [SPA measurement](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications), [consent debugging](https://developers.google.com/tag-platform/security/guides/consent-debugging).
