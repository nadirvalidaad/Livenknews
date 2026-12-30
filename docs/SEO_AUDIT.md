# SEO Milestone 1: audit (2026-12-30)
Source: code and database. The live site, Core Web Vitals and Google indexing were NOT checked.

## Already present
Server-rendered pages; article title, description, canonical, hreflang for linked editions, Open Graph, NewsArticle JSON-LD with dates and author; robots.txt; XML and News sitemaps (48h); RSS; noindex on newsroom and ID verify; 404 for unknown URLs.

## Data (6 published: 4 Hindi, 2 English)
4 without SEO title, 1 without any description, 1 short body, 0 linked translations, 0 without photo.

## Gaps
High
1. Resolved 2026-12-30: live robots.txt and sitemap.xml (sent by owner) use correct absolute URLs.
1b. 36 of 46 active categories have no story, yet their pages (both languages) are in the sitemap: thin pages.
2. No page cache: fetch has revalidate 60 but OpenNext has no incremental cache configured, so visits likely query Supabase every time. Confirm with response headers.
3. Site runs on a workers.dev subdomain. An own domain is strongly advisable before building search authority (paid; owner approval).
4. No max-image-preview:large.
Medium
5. No meta description on home, category, location, latest, author pages.
6. Category, location, latest, policy pages lack hreflang; location lacks canonical; no x-default.
7. /search and /saved are indexable.
8. No Organization, WebSite or BreadcrumbList data; publisher has no url.
9. Sitemap lacks location and author pages; loads full article bodies (slow as archive grows); capped at 1000 per language.
10. Images: no width/height (layout shift), no srcset, hero has no high fetch priority.
Low
11. Unpublished stories return 404, not 410. /n/ short links use 307.
12. No archive pagination rules, broken-link check or duplicate check.
13. No analytics; adding GA4 needs a privacy policy update first.
14. Contact and grievance details are placeholders (trust signal).
15. Third-party ad scripts can hurt Core Web Vitals.
