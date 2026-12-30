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
- Page cache: OpenNext incremental cache on Workers KV, 5 minute revalidate. Needs a KV namespace and config change. Check free write limit first.
- List queries and sitemaps stop loading article bodies.
- Image width/height, hero priority.
- Measure with PageSpeed before and after; field data only exists once there is traffic.

## Milestone 3 changes (no schema)
Leave empty categories out of the sitemap and noindex them; max-image-preview:large; descriptions, canonical, hreflang, x-default; noindex search/saved; Organization, WebSite, BreadcrumbList; sitemap locations and authors; image sizes; lighter queries; page cache.

## Risks
KV cache can show a story or an unpublish up to 5 minutes late. A workers.dev address limits long-term SEO; a domain is a paid choice.
