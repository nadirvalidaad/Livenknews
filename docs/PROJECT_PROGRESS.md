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
- Photos of drafts are in the public bucket under unguessable names.
