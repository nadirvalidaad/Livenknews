// Sends queued push campaigns through OneSignal. Takes no input, so it is safe without a login:
// it only processes rows that the database already queued, and each row is claimed once.
// Secret needed: ONESIGNAL_REST_API_KEY. Optional: SITE_URL.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = Deno.env.get("SITE_URL") ?? "https://livenknews.aichatting.workers.dev";
const API = "https://api.onesignal.com/notifications";
const BATCH = 2000;

/** Same campaign and batch give the same key, so a retry is not delivered twice. */
async function idempotency(text: string) {
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

Deno.serve(async () => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const key = Deno.env.get("ONESIGNAL_REST_API_KEY");
  const appId = (await db.from("push_settings").select("app_id").single()).data?.app_id;
  const headers = { Authorization: `Key ${key}`, "Content-Type": "application/json" };
  const now = () => new Date().toISOString();

  // A run that died half way is queued again.
  await db.from("push_campaigns").update({ status: "queued" }).eq("status", "sending").lt("claimed_at", new Date(Date.now() - 5 * 60000).toISOString());
  const due = await db.from("push_campaigns").select("id").eq("status", "queued").lte("scheduled_at", now()).order("scheduled_at").limit(5);

  for (const { id } of due.data ?? []) {
    const claim = await db.from("push_campaigns").update({ status: "sending", claimed_at: now() }).eq("id", id).eq("status", "queued").select("*").maybeSingle();
    const c = claim.data;
    if (!c) continue;
    const finish = (patch: Record<string, unknown>) => db.from("push_campaigns").update(patch).eq("id", id);
    if (!key || !appId) {
      await finish({ status: "failed", error: "OneSignal setup पूरा नहीं (App ID या REST API key)" });
      continue;
    }
    try {
      let { title, message, url, image_url: image } = c;
      if (c.kind === "article") {
        const read = await db.from("articles").select("headline,summary,slug,language_code,status,deleted_at,article_media(object_path,is_featured)").eq("id", c.article_id).maybeSingle();
        // A failed read is retried and reported; it must not look like an unpublished story.
        if (read.error) throw new Error(`Article could not be read: ${read.error.message}`);
        const a = read.data;
        if (!a || a.status !== "published" || a.deleted_at || Date.now() - Date.parse(c.created_at) > 6 * 3600000) {
          await finish({ status: "skipped", error: "खबर अब published नहीं है या बहुत पुरानी हो गई" });
          continue;
        }
        title = a.headline.slice(0, 120);
        message = (a.summary || (a.language_code === "hi" ? "पूरी खबर पढ़ें।" : "Read the full story.")).slice(0, 180);
        url = `/${a.language_code}/article/${encodeURIComponent(a.slug)}`;
        const photo = (a.article_media as { object_path: string; is_featured: boolean }[]).find((m) => m.is_featured);
        image = photo ? `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/article-media-public/${photo.object_path}` : null;
      }
      const link = !url ? SITE : url.startsWith("/") ? SITE + url : url;
      let targets: string[];
      if (c.audience === "test") {
        const s = await db.from("push_subscribers").select("subscription_id").eq("subscription_id", c.target_id).eq("active", true).maybeSingle();
        targets = s.data ? [s.data.subscription_id] : [];
      } else {
        targets = [];
        // The API returns at most 1000 rows at a time.
        for (let from = 0;; from += 1000) {
          const page = await db.rpc("push_recipient_ids", { p_audience: c.audience, p_article: c.article_id, p_target: c.target_id }).range(from, from + 999);
          if (page.error) throw new Error("Audience could not be read");
          targets.push(...page.data as string[]);
          if (page.data.length < 1000) break;
        }
      }
      const providers: string[] = [];
      const invalid: string[] = [];
      for (let i = 0; i < targets.length; i += BATCH) {
        const res = await fetch(API, {
          method: "POST", headers, signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            app_id: appId, target_channel: "push", include_subscription_ids: targets.slice(i, i + BATCH),
            headings: { en: title }, contents: { en: message }, url: link,
            ...(image ? { chrome_web_image: image } : {}),
            chrome_web_icon: `${SITE}/icon-192.png`,
            idempotency_key: await idempotency(`${id}:${i}`),
          }),
        });
        const out = await res.json().catch(() => null);
        if (!res.ok) throw new Error(`OneSignal HTTP ${res.status}: ${JSON.stringify(out?.errors ?? "").slice(0, 200)}`);
        if (out?.id) providers.push(out.id);
        invalid.push(...(out?.errors?.invalid_player_ids ?? out?.errors?.invalid_subscription_ids ?? []));
      }
      if (invalid.length) await db.from("push_subscribers").update({ active: false, revoked_at: now() }).in("subscription_id", invalid.slice(0, 500));
      await finish({ status: "sent", sent_at: now(), recipients: targets.length, provider_ids: providers, title, message, url: link, image_url: image, error: targets.length ? null : "कोई subscriber नहीं मिला" });
    } catch (e) {
      console.error("push", (e as Error).message);
      const attempts = c.attempts + 1;
      await finish({ attempts, error: (e as Error).message.slice(0, 250), status: attempts >= 3 ? "failed" : "queued", scheduled_at: new Date(Date.now() + attempts * 2 * 60000).toISOString() });
    }
  }

  // Delivery and click numbers as reported by OneSignal.
  if (key && appId) {
    const sent = await db.from("push_campaigns").select("id,provider_ids").eq("status", "sent").gte("sent_at", new Date(Date.now() - 86400000).toISOString())
      .or(`stats_at.is.null,stats_at.lt.${new Date(Date.now() - 30 * 60000).toISOString()}`).limit(5);
    for (const c of sent.data ?? []) {
      let delivered = 0, failed = 0, clicked = 0, ok = true;
      for (const n of (c.provider_ids as string[]).slice(0, 5)) {
        const res = await fetch(`${API}/${n}?app_id=${appId}`, { headers, signal: AbortSignal.timeout(8000) }).catch(() => null);
        if (!res?.ok) { ok = false; continue; }
        const d = await res.json();
        delivered += d.successful ?? 0; failed += (d.failed ?? 0) + (d.errored ?? 0); clicked += d.converted ?? 0;
      }
      await db.from("push_campaigns").update({ stats_at: now(), ...(ok && c.provider_ids.length ? { delivered, failed, clicked } : {}) }).eq("id", c.id);
    }
  }
  return Response.json({ processed: due.data?.length ?? 0 });
});
