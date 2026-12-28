# AI assistant

Structure is in place; no provider is switched on and no key exists.

- Server: Edge Function `ai-assistant` (deployed). Checks the newsroom user, applies a daily limit (default 20, or `ai_limits`), records `ai_jobs` and `ai_usage_logs`.
- Uses only providers that are enabled, have their secret, and have an enabled `free_tier_only` model. Primary first, then the others.
- Tasks: headline, summarize, rewrite, translate. Suggestions only; nothing is saved to an article automatically.
- Voice typing uses the browser's speech service (may send audio to the browser vendor) and needs no key.

## To switch on a provider (later)
1. Supabase dashboard > Edge Functions > Secrets: add `GROQ_API_KEY`, `GEMINI_API_KEY` or `NVIDIA_NIM_API_KEY`. Never put keys in chat or GitHub.
2. Check the provider's current free model names, add a row in `ai_models`.
3. Set `ai_providers.is_enabled = true` (and `is_primary` on one).

Not tested against any real provider yet.
