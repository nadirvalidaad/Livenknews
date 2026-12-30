# AI News Intelligence: milestone report (2026-12-29)

## Milestones 1-3 (audit, dashboard, reporter tools)
Built: Super Admin radar (India, UP, World, Sports, Trends), reporter writing tools, editorial approval, Hindi/English linking, SEO fields.

## Milestone 4: data sources and limits
| Need | Source | Cost | Reliability |
|---|---|---|---|
| News | Publisher RSS (BBC, The Hindu, Indian Express, NDTV, Al Jazeera), PIB | No fee | Feeds can change or block; failures are shown on screen. Not verified from the live site. Check publisher terms before commercial reuse |
| Trends | Google Trends public RSS | No fee | Not a guaranteed API; interest signal only |
| AI text | Gemini, Groq, NVIDIA keys in Cloudflare | Free tiers; exact limits differ by account (check each console) | App limit: 20 requests per user per day |
| Live cricket | Proposed: CricketData.org (key not added yet) | Free 100 hits/day; $5.99/mo for 2,000/day | PENDING. Near-live only; confirm commercial-use terms |
| Phone notifications | Web Push (needs VAPID keys) | No fee for Web Push itself | PENDING |

### Cricket options (checked 2026-12-30)
- CricketData.org: free 100 hits/day, no card. https://cricketdata.org/pricing/
- Sportmonks: free plan has few leagues; ODI and ICC World Cup need the EUR 75/mo plan. https://www.sportmonks.com/cricket-api/plans-pricing/
- Goalserve: about $125/mo.
- Plan: key stored as Cloudflare secret `CRICKET_API_KEY`, server-side cache of 5+ minutes, poll only during matches. No purchase without owner approval.

## Milestone 5: security
- RLS is on for all 39 public tables.
- /radar checks the Super Admin role on the server. Admin and reporters get 403.
- Reporters cannot publish or change published stories (database triggers; rolled-back SQL test).
- Admin cannot create or change Admin/Super Admin accounts.
- AI keys stay in the server; browser gets suggestions only.
- Advisors: `verify_member` is public on purpose (ID card check); `submission_rate_limits` has no policy on purpose (server only).
- Advisor check 2026-12-30: no errors. `radar_state` has RLS with no policy (server only). `pg_net` is installed in the public schema (warning; left as is, the cron job depends on it).
- Leaked password protection needs the Supabase Pro plan. On Free: set minimum password length 10+ with letters and digits (Authentication settings). Owner action.
- Known bug, dormant: newsroom-admin `review_tip` rejects every assignee (UUID pattern misses one group). No screen calls it yet; fix when the tips screen is built.

## Milestone 6: testing and acceptance
Tested: type check and production build; SQL role checks; /radar returns 403 without login.
NOT tested: real logins (admin, reporter), real AI request, live feeds, phone layout.

Not built: scheduled/continuous collection, morning and performance summaries, rising/falling status, viral score, pushed alerts, disease-specific verification against health authorities, five headline suggestions (three today), server-side AI drafts into the review queue.

## Milestone 2: dashboard
Radar opens on a dashboard: 24-hour figures, alerts, India, UP, World, Sports, Trends, data coverage. Verification shows source counts only; no story is marked Verified or Disputed.

## Update: trend and headlines
- 24-hour view shows Rising/Stable/Falling when a story has 2+ headlines. Headline help now asks for five.

## Update: scheduled collection (migration 035)
- radar-collect runs every 30 minutes (pg_cron). First run: 259 headlines, 11 of 11 feeds succeeded from Supabase. Kept 7 days.
- Radar > "24 घंटे": top 10 story groups from the last day, available any morning. It is built on open, not sent as a notification.
- "Not built" above no longer includes scheduled collection or the summary view.

## AI story from radar
- "AI खबर" writes headline, summary, body and SEO from publishers' feed summaries (full text only for PIB releases), credits the sources, and opens an unsaved draft. Publishing asks the editor to confirm facts were checked. One AI request per click.
- Article pages add keywords/tags (story keywords, section, place, reporter, LIVE NK NEWS, NK News), author and richer NewsArticle data.

## Milestone 3 check (2026-12-30)
- Reporter writing tools complete except slug suggestion. AI photo caption now fills the caption field.
- Rolled-back SQL: Section Editor cannot manage an article with no assignment or with a category assignment only; reporter, Section Editor and Admin see 0 radar rows.
