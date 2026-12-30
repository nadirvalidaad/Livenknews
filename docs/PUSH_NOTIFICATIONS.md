# Web push (OneSignal)

## Parts
- Reader: /hi|en/notifications (consent, preferences, unsubscribe); prompt card on story pages.
- Service worker: public/push/onesignal/OneSignalSDKWorker.js (own scope; /sw.js unchanged).
- Database: migration 039 (push_settings, push_subscribers, push_campaigns).
- Edge functions: push (public), push-send (queue worker, pg_cron every minute).
- Newsroom: 🔔 tab (stats, campaigns, test, schedule, cancel, history).

## Setup (owner)
1. onesignal.com: free account, new app, Web platform, "Custom Code", site URL = the live site.
2. Newsroom 🔔 tab > Setup: paste the App ID (public).
3. Supabase > Edge Functions > Secrets: ONESIGNAL_REST_API_KEY. Never in chat or GitHub.

## Limits and not built
- Free web push: up to 10,000 subscribers per send (third-party pages checked 2026-12-30; confirm in OneSignal).
- Not built: daily digest, pause/resume (cancel only), login linking (readers have no accounts),
  "Following" state on buttons, automatic "update" notification (send a custom one).
- Quiet hours skip the message; it is not delivered later.
- "Admin" role counts as chief editor, so it can send campaigns.
