// Public endpoint for readers' notification preferences. A reader proves ownership with a random
// token kept in their browser; only its hash is stored. No personal details are accepted.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ids = (v: unknown) => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && uuid.test(x)) : [])].slice(0, 100);
const hour = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 23 ? v as number : null);
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const columns = "active,all_news,breaking,categories,locations,quiet_from,quiet_to";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const body = await req.json().catch(() => null);
  if (!body) return reply({ error: "Invalid request" }, 400);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  if (body.action === "config") {
    const s = await db.from("push_settings").select("app_id").single();
    return s.error ? reply({ error: "Unavailable" }, 500) : reply({ appId: s.data.app_id });
  }
  const token = String(body.token ?? "");
  if (!/^[0-9a-f]{32,64}$/.test(token)) return reply({ error: "Invalid request" }, 400);
  const token_hash = await hash(token);
  const found = await db.from("push_subscribers").select(`id,${columns}`).eq("token_hash", token_hash).maybeSingle();
  if (found.error) return reply({ error: "Unavailable" }, 500);
  if (body.action === "get") return reply({ prefs: found.data });

  const now = new Date().toISOString();
  if (body.action === "unsubscribe") {
    if (found.data) await db.from("push_subscribers").update({ active: false, revoked_at: now, updated_at: now }).eq("id", found.data.id);
    return reply({ success: true });
  }
  if (body.action !== "save") return reply({ error: "Unknown action" }, 400);

  const p = body.prefs ?? {};
  const row: Record<string, unknown> = {
    token_hash, updated_at: now,
    all_news: p.all_news !== false, breaking: p.breaking !== false,
    categories: ids(p.categories), locations: ids(p.locations),
    quiet_from: hour(p.quiet_from), quiet_to: hour(p.quiet_to),
  };
  const subscription = String(body.subscription_id ?? "");
  if (uuid.test(subscription)) {
    Object.assign(row, {
      subscription_id: subscription, active: true, revoked_at: null,
      source: body.source === "installed-pwa" ? "installed-pwa" : "website",
      platform: String(body.platform ?? "").slice(0, 30), browser: String(body.browser ?? "").slice(0, 30),
    });
    if (!found.data?.active) row.consent_at = now;
    // One browser, one record: a cleared token must not leave a second copy behind.
    await db.from("push_subscribers").delete().eq("subscription_id", subscription).neq("token_hash", token_hash);
  }
  if (!found.data) {
    const ip = await hash(`nk:${req.headers.get("x-forwarded-for")?.split(",")[0] ?? ""}`);
    const recent = await db.from("push_subscribers").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", new Date(Date.now() - 3600000).toISOString());
    if ((recent.count ?? 0) >= 30) return reply({ error: "Too many requests" }, 429);
    row.ip_hash = ip;
  }
  const saved = await db.from("push_subscribers").upsert(row, { onConflict: "token_hash" }).select(columns).single();
  return saved.error ? reply({ error: "Could not save" }, 500) : reply({ prefs: saved.data });
});
