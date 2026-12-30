# Progress (2026-12-27)

## Done
- Next.js + TypeScript + Tailwind foundation, proposed design tokens
- /hi and /en: home, article, category, location, search
- Type check and production build pass

- /newsroom: sign-in, own article list, create, edit, publish, unpublish (build passes; not yet tried in a browser)

## Not verified
- Live data: the build environment cannot reach supabase.co
- Visual/mobile QA

## Blockers
1. Article triggers (024, 025) and admin signup (026) fixed; rolled-back SQL test of signup, draft, publish, edit, unpublish passed.
2. Super Admin account created and verified.

## Pending
Role dashboards, user invitations, legal pages, sitemaps, media upload policies,
public forms, ads, analytics, AI (providers disabled), other states' districts,
pagination, Cloudflare deployment (configured, not deployed). Editorial controls for Chief Editor.

## Known issues
- newsroom-admin `review_tip`: assignee UUID regex is missing one group, so assigning a tip always fails.

## Added later
- Article photo upload (028) and anonymous read fix (027).
- Still broken for anonymous visitors: policies on article_tags, advertisements, ad_placements, site_settings call private.* (fix before using them publicly).
- Fixed 2026-12-30 (migration 036): new draft photos go to the private bucket and are copied to the public one on publish. SQL role test passed (rolled back); real upload and publish not yet tried.

## 2026-12-28: frontend redesign
- New NK logo, favicon, app icons, share image and web manifest.
- New pages: latest (timeline), sections, states (pick "my state"), saved stories, reporter page, 404.
- Article page: progress bar, text size, save, edition switch. Newsroom buttons and header reworked.
- Checked with phone-size screenshots against local sample data, not against the live site or a real device.
- PWA: service worker (readers only, newsroom never cached), offline page, header install button. Photo share card drawn in the browser on article pages.
- Migration 029 (read own role, applied): Chief Editor now sees editorial controls. Photo caption and credit in editor and article page.
- AI assistant structure and voice typing added (docs/AI_ASSISTANT.md). Providers off.
- Migration 030 (applied): visitor reads for tags, ads, settings. State pages include district stories. Editor warns on language mismatch. Still open: newsroom-admin review_tip assignee check.
- Dark mode for readers (follows phone setting; toggle in top bar). Pending by user request: phone testing and breaking-news notifications.
- Migration 031 (applied): staff ID card with QR in newsroom, public check at /[lang]/verify/[id]. Card has no photo yet.

## 2026-12-29 — Milestone 1: logo, home page, sharing
- Owner's logo used on site, app icons and link preview. The map on the globe was replaced with a plain grid globe (boundary depiction risk).
- Smaller lead story; section tiles fill the home page when there are few stories.
- Short share link `/n/<first 8 of article id>`; link preview card; chat-app crawlers allowed in robots (search engines still blocked).
- New photo uploads: max 1280px, logo stamped top-right. Older photos unchanged.
- Not verified on a real phone or with a real WhatsApp preview.

## 2026-12-29 — Milestone 2: ads control
- Newsroom → Ads (super admin): paste code, choose position, device, language; on/off per ad and for all; in-article count and spacing (`site_settings.ads`).
- Ad code runs in a sandboxed iframe without `allow-same-origin`. Popunder / social-bar formats do not work this way, by design.
- Privacy policy text updated for ads. No migration needed.
- Tested with a mock ad only; not with real Adsterra code or a real admin login.
- Local ads: banner/poster upload with link or phone number and start/end dates (migration 032 adds `advertisements.image_path`; not logo-stamped).
- Popunder / social bar slot (owner asked for it): runs in the page, so it could read site storage. Never loaded where a newsroom session exists; this reduces but does not remove the risk. Off until the admin adds a code and confirms. Use a separate browser for the newsroom when it is on.

## 2026-12-29 — Home feed, Reels, reporter app
- Home: more stories, "show more" (`/feed`), state and category blocks only where stories exist.
- `/[lang]/reels`: swipe-through text+photo stories; replaces "Latest" in the bottom bar.
- Separate installable "NK Desk" app for `/newsroom` (`public/newsroom.webmanifest`). Phones that already installed the public app may need the browser's "Add to Home screen". Not tested on a real phone.

## 2026-12-29 — Ads fix, reporter accounts, profiles, search
- Ads get `allow-same-origin` only in browsers without a newsroom session. A network's script can therefore read public-site storage and alter the page for readers.
- `team-admin` function: Super Admin creates accounts with a password (not Super Admin) and edits name/title. Not yet tried with a real login.
- Author page shows photo and story count. Home shows 5 sections and 5 states with "see all".
- Indexing switched on; Google verification meta added.

## Editorial approval (migration 033)
- Reporters: draft → "Review के लिए भेजें". Super Admin, Chief Editor or the assigned Section Editor publishes or returns with a note.
- Reporters cannot change a published story or its photo. Enforced by database triggers.
- Checked with rolled-back SQL: reporter publish blocked, submit ok, edit of published blocked, admin publish ok. Not tried with a real reporter login.

## Reporter writing assistant
- Editor panel: full story from notes, improve, introduction, grammar, translate, headlines, summary, SEO, photo caption; apply/undo; missing-information notice. ai-assistant redeployed. Not tried with a real provider request.
- Voice notes use the phone keyboard microphone; no transcription service.

## Super Admin news radar (first version)
- Newsroom > Radar: India, UP, World, Sports, Trends from public RSS, read on request, nothing stored. /radar checks the Super Admin role on the server.
- Headline grouping is a word-overlap estimate; it cannot detect syndication. No viral/priority scores. "Draft बनाओ" opens an unsaved draft; publishing is blocked while research notes remain.
- Not done: live scores (needs a sports data API), alerts, scheduled collection, Hindi/English story linking. Feeds not verified from the live site.

## Admin role (migration 034)
- Admin = Chief Editor permissions plus Team management; no Ads, no Radar. Only a Super Admin can create or change Admin/Super Admin accounts.
- Fixed: service_role had no table grants, so server functions rejected every caller ("Super Admin access required"). Checked with rolled-back SQL; not tried with a real login.

## Hindi/English linking
- Editor button "English/हिन्दी version" opens or creates the other edition of the same story (same story_id; category and location copied, photo not). The public article page already links the two once both are published. Not tried with a real login.

## SEO fields
- Editor has SEO title, description, keywords; AI SEO result fills them. Public article metadata already used title and description.

## Feeds
- /news-sitemap.xml (last 48 hours, listed in robots.txt), /rss and /rss?lang=en.
