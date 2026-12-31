# SEO Milestone 2: architecture plan (2026-12-30). Awaiting owner approval.

## Three separate parts
- Public site: server rendering, metadata and JSON-LD only; no SEO scripts.
- Background: Supabase Edge Function + pg_cron (same pattern as radar-collect).
- Command Center: lazy-loaded tab in /newsroom, Super Admin only, checked on server and by RLS.

## Database impact
- M3, M4: none.
- M5: seo_gsc_daily, seo_audit_runs, seo_findings (RLS: super admin select; server writes).
- M6: articles.focus_keyword. M7: seo_keywords.

## Integrations (all start as "disconnected")
| Source | Cost | Limit (checked 2026-12-30) | Needs from owner |
|---|---|---|---|
| Search Console API | free | URL inspection 2000/day per site | verified property, Google Cloud service account added as user |
| PageSpeed Insights API | free | about 25,000/day (third-party figure) | API key |
| GA4 Data API | free | 200,000 tokens/day per property | GA4 property; privacy policy update first |
| Bing Webmaster API | to verify before M5 | to verify | Bing account |
| Google Trends | existing RSS | no guarantee | nothing |
Secrets live in Supabase/Cloudflare secrets only. Keyword search volume and backlinks: no free source chosen; shown as "not available".

## Performance
- Page cache: deferred (2026-12-30). KV free plan allows 1,000 writes/day; a 5 minute revalidate uses up to 288 per cached entry per day, so a few entries exhaust it. Revisit with traffic (R2, paid plan, or CDN cache on an own domain).
- List queries and sitemaps stop loading article bodies.
- Image width/height, hero priority.
- Measure with PageSpeed before and after; field data only exists once there is traffic.

## Milestone 3 changes (no schema)
Leave empty categories out of the sitemap and noindex them; max-image-preview:large; descriptions, canonical, hreflang, x-default; noindex search/saved; Organization, WebSite, BreadcrumbList; sitemap locations and authors; image sizes; lighter queries.

## Risks
A workers.dev address limits long-term SEO; a domain is a paid choice.

## Milestone 3 (2026-12-30)
Done: large image preview, descriptions, canonical/hreflang/x-default, noindex search, saved and empty categories, Organization/WebSite/Breadcrumb data, lighter sitemaps with places and authors, hero image priority. Type check, build and local head tags checked; NOT checked on the live site with real data, rich results test not run.
Not done: page cache (see above), image width/height (sizes not stored), 410 for removed stories.

## Milestone 4 (2026-12-30)
Already in place: News sitemap (48h), NewsArticle data, linked editions with self canonical. Added: author URL and title, ProfilePage data, og:locale, RSS discovery, policy links in publisher data, images in sitemap. Build and local head check passed; rich results and News inclusion NOT verified. Linked Hindi/English pairs so far: 0 (editorial work).

## Milestone 5 (2026-12-30)
Done: migration 038 (RLS Super Admin read, server write), seo-sync function (Search Console, needs secret GSC_SERVICE_ACCOUNT_JSON), lazy-loaded SEO tab with real content audit. Audit SQL checked in a rolled-back test; build passed. NOT tested: real Super Admin login, Google connection.
Modules still missing: PageSpeed, GA4, Bing, Trends, competitors, automation schedule, settings.

## Milestone 6 (done)
Reporter SEO assistant in the story editor (`src/lib/seocheck.ts`). Live checks and a search preview; no schema change. The first keyword is treated as the focus keyword, so `articles.focus_keyword` was not added. Not tested with a real reporter login.

## Milestone 7 (done)
Target keywords (`seo_keywords`, Super Admin only), coverage from our own stories, Search Console content gaps, quiet sections and old stories. No volume, difficulty or ranking estimates. Visible keyword tags were removed from story pages (kept in metadata and structured data).

## Milestone 8 (done)
Daily SEO audit at 06:00 IST (pg_cron, migration 042) and a monitoring box in the SEO tab (public pages, failed notifications and AI jobs, last audit). No outside alerts (email/SMS) and no automatic Search Console sync.

## Milestone 9 (QA, 2026-12-31)
Typecheck and builds pass. Local production smoke test: public pages, newsroom, robots, manifest and both service workers return 200, unknown URL 404; public pages load about 186 KB gzipped JS, newsroom about 401 KB (no data: Supabase was unreachable from the test machine). Database advisors reviewed, one missing index added (043). Still open: PageSpeed on the live site, real-phone and real-login tests, leaked-password protection (Supabase Auth setting).
