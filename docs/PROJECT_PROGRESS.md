# Progress (2026-12-27)

## Done
- Next.js + TypeScript + Tailwind foundation, proposed design tokens
- /hi and /en: home, article, category, location, search
- Type check and production build pass

## Not verified
- Live data: the build environment cannot reach supabase.co
- Visual/mobile QA

## Blockers
1. Article update triggers fixed (024, 025); publish test with a real account pending.
2. No Super Admin account yet (0 Auth users).

## Pending
Newsroom login and dashboards, editor, legal pages, sitemaps, media upload policies,
public forms, ads, analytics, AI (providers disabled), other states' districts,
pagination, Cloudflare deployment (OpenNext adapter).

## Known issues
- newsroom-admin `review_tip`: assignee UUID regex is missing one group, so assigning a tip always fails.
