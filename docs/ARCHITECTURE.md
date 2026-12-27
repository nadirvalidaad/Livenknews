# Architecture
- `src/app/[lang]`: public site (server components, 60s data revalidation)
- `src/lib/data.ts`: public reads with the publishable key; RLS is the security boundary
- `/newsroom`: client-side Supabase Auth, RLS enforced; privileged actions only via the `newsroom-admin` Edge Function
- Hindi and English are separate article rows linked by `story_id`, published independently
- Reporters publish their own articles directly; do not change without owner approval
- Brand colours live in `src/app/globals.css`; identity is a proposal, not final
- Editor note: insert articles without RETURNING (`.select()`); the read policy cannot see the row inside the same statement. Generate the id first.
