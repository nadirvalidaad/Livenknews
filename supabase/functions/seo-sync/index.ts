// Super Admin only. Copies the last 28 days of Search Console data into seo_gsc_daily.
// Needs the secret GSC_SERVICE_ACCOUNT_JSON; without it, reports "disconnected".
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = Deno.env.get("GSC_SITE_URL") ?? "https://livenknews.aichatting.workers.dev/";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const b64 = (d: Uint8Array | string) => btoa(typeof d === "string" ? d : String.fromCharCode(...d)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function token(account: { client_email: string; private_key: string }) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify({
    iss: account.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  }))}`;
  const der = Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(body)));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${body}.${b64(sig)}` }),
  });
  if (!res.ok) throw new Error(`Google login failed (${res.status})`);
  return (await res.json()).access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
  const { data: user } = await caller.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
  if (!user.user) return reply({ error: "Login required" }, 401);
  const role = await caller.from("user_roles").select("roles(code)").eq("user_id", user.user.id).maybeSingle();
  if ((role.data?.roles as unknown as { code: string } | null)?.code !== "super_admin") return reply({ error: "Super Admin only" }, 403);

  const secret = Deno.env.get("GSC_SERVICE_ACCOUNT_JSON");
  if (!secret) return reply({ status: "disconnected" });
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const state = await db.from("seo_state").select("last_sync").single();
  if (state.data?.last_sync && Date.now() - Date.parse(state.data.last_sync) < 10 * 60000) return reply({ status: "connected", skipped: true });

  try {
    const access = await token(JSON.parse(secret));
    const day = (ago: number) => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
    for (const dimension of ["date", "query", "page"]) {
      const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
        method: "POST", signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
        body: JSON.stringify({ startDate: day(28), endDate: day(0), dimensions: [dimension], rowLimit: 50, dataState: "all" }),
      });
      if (res.status === 403) throw new Error("Search Console में service account को user नहीं जोड़ा गया, या API enable नहीं है (403)");
      if (!res.ok) throw new Error(`Search Console: HTTP ${res.status}`);
      const rows = ((await res.json()).rows ?? []) as { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
      const cleared = await db.from("seo_gsc_daily").delete().eq("dimension", dimension);
      if (cleared.error) throw new Error("Could not save");
      if (rows.length) {
        const saved = await db.from("seo_gsc_daily").insert(rows.map((r) => ({ dimension, key: r.keys[0].slice(0, 500), clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position })));
        if (saved.error) throw new Error("Could not save");
      }
    }
    await db.from("seo_state").update({ last_sync: new Date().toISOString(), message: null }).eq("id", true);
    return reply({ status: "connected" });
  } catch (e) {
    const message = e instanceof SyntaxError ? "Secret का JSON अधूरा या गलत है" : e instanceof Error ? e.message : "Unknown error";
    await db.from("seo_state").update({ message }).eq("id", true);
    return reply({ status: "error", message });
  }
});
