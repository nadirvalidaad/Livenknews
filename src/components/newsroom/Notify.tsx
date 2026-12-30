"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";
import { uploadPhoto } from "@/lib/upload";
import { photoUrl } from "@/lib/media";
import type { Option } from "./Editor";

type Stats = { total: number; active: number; website: number; pwa: number; all_news: number; breaking: number; categories: { name: string; n: number }[] | null; locations: { name: string; n: number }[] | null };
type Campaign = { id: string; kind: string; title: string | null; status: string; scheduled_at: string; recipients: number | null; delivered: number | null; failed: number | null; clicked: number | null; error: string | null };
type Story = { headline: string; slug: string; language_code: string; summary: string | null };

const status: Record<string, string> = { queued: "कतार में", sending: "जा रही है", sent: "OneSignal को भेजी", failed: "विफल", cancelled: "रद्द", skipped: "छोड़ी गई" };
const when = (s: string) => new Date(s).toLocaleString("hi-IN", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" });

export function Notify({ userId, isSuper, categories, places }: { userId: string; isSuper: boolean; categories: Option[]; places: Option[] }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [list, setList] = useState<Campaign[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [appId, setAppId] = useState("");
  const [auto, setAuto] = useState(true);
  const [f, setF] = useState({ title: "", message: "", url: "", image: "", audience: "all", target: "", at: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));

  const load = useCallback(async () => {
    const db = supabase();
    const [s, c, cfg, a] = await Promise.all([
      db.rpc("push_stats"),
      db.from("push_campaigns").select("id,kind,title,status,scheduled_at,recipients,delivered,failed,clicked,error").order("created_at", { ascending: false }).limit(30),
      db.from("push_settings").select("app_id,auto_send").single(),
      db.from("articles").select("headline,slug,language_code,summary").eq("status", "published").is("deleted_at", null).order("published_at", { ascending: false }).limit(30),
    ]);
    const failed = s.error ?? c.error ?? cfg.error ?? a.error;
    if (failed) return setMessage(failed.message);
    setStats(s.data as Stats);
    setList(c.data ?? []);
    setStories(a.data ?? []);
    setAppId(cfg.data!.app_id ?? "");
    setAuto(cfg.data!.auto_send);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function run(job: () => Promise<string>) {
    setBusy(true);
    setMessage("");
    try {
      setMessage(await job());
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const settings = () => run(async () => {
    const { data, error } = await supabase().from("push_settings").update({ app_id: appId.trim() || null, auto_send: auto, updated_at: new Date().toISOString() }).eq("id", true).select("id");
    if (error || !data.length) throw new Error(error ? "App ID सही नहीं है" : "सिर्फ़ Super Admin बदल सकता है");
    return "Save हो गया।";
  });

  const create = (audience: string, target: string | null) => supabase().rpc("push_create", {
    p_title: f.title, p_message: f.message, p_audience: audience, p_target: target, p_url: f.url, p_image: f.image,
    p_at: audience !== "test" && f.at ? new Date(f.at).toISOString() : null,
  }).then(({ error }) => { if (error) throw new Error(error.message); });

  const test = () => run(async () => {
    const mine = localStorage.getItem("nk-push-sub");
    if (!mine) throw new Error("पहले इसी browser में website के 🔔 page से Notification चालू करें।");
    await create("test", mine);
    return "Test कतार में है, 1–2 मिनट में आएगा।";
  });

  const send = () => run(async () => {
    const target = ["category", "location"].includes(f.audience) ? f.target || null : null;
    const { data: n, error } = await supabase().rpc("push_audience", { p_audience: f.audience, p_target: target });
    if (error) throw new Error(error.message);
    const recent = list.filter((c) => c.kind === "custom" && Date.now() - Date.parse(c.scheduled_at) < 86400000).length;
    const warn = recent >= 3 ? `\n\n⚠️ 24 घंटे में ${recent} custom notification पहले ही हैं। बार-बार भेजने से लोग बंद कर देते हैं।` : Number(n) > 5000 ? "\n\n⚠️ यह बड़ा campaign है।" : "";
    if (!confirm(`लगभग ${n} लोगों को ${f.at ? "तय समय पर " : ""}भेजें?\n\n${f.title}\n${f.message}${warn}`)) return "";
    await create(f.audience, target);
    setF((o) => ({ ...o, title: "", message: "", url: "", image: "", at: "" }));
    return "कतार में डाल दी गई।";
  });

  const targets = f.audience === "category" ? categories : f.audience === "location" ? places : null;

  return (
    <div className="space-y-5">
      {message && <p role="status" className="font-semibold text-accent">{message}</p>}
      {stats && (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["कुल", stats.total], ["Active", stats.active], ["App", stats.pwa], ["Website", stats.website], ["सभी खबरें", stats.all_news], ["Breaking", stats.breaking]].map(([k, v]) => (
            <div key={k} className="border border-line bg-white p-2"><dd className="text-xl font-bold">{v}</dd><dt className="text-xs text-muted">{k}</dt></div>
          ))}
        </dl>
      )}
      {stats && [["विषय", stats.categories], ["इलाके", stats.locations]].map(([title, rows]) => Array.isArray(rows) && rows.length > 0 && (
        <p key={title as string} className="text-sm"><b>{title as string}:</b> {rows.map((r) => `${r.name} ${r.n}`).join(" · ")}</p>
      ))}
      <p className="text-xs text-muted">OneSignal free plan: एक send में 10,000 web subscribers तक।{stats && stats.active > 8000 ? " ⚠️ आप सीमा के पास हैं।" : ""}</p>

      <section className="grid gap-2 rounded border border-line bg-white p-4">
        <h2 className="text-lg">नया notification</h2>
        <select className="field" aria-label="खबर चुनें" value="" onChange={(e) => { const s = stories.find((x) => x.slug === e.target.value); if (s) setF((o) => ({ ...o, title: s.headline.slice(0, 120), message: (s.summary ?? "पूरी खबर पढ़ें।").slice(0, 180), url: `/${s.language_code}/article/${encodeURIComponent(s.slug)}` })); }}>
          <option value="">खबर चुनें (वैकल्पिक)…</option>
          {stories.map((s) => <option key={s.slug} value={s.slug}>{s.headline}</option>)}
        </select>
        <input className="field" placeholder="Title" maxLength={120} value={f.title} onChange={(e) => set("title", e.target.value)} />
        <textarea className="field" placeholder="Message" maxLength={240} rows={2} value={f.message} onChange={(e) => set("message", e.target.value)} />
        <input className="field" placeholder="Link (खाली = home page)" value={f.url} onChange={(e) => set("url", e.target.value)} />
        <label className="grid gap-1 text-sm">Photo (वैकल्पिक)
          <input type="file" accept="image/jpeg,image/png,image/webp" className="field" onChange={(e) => { const file = e.target.files?.[0]; if (file) void run(async () => { const { path } = await uploadPhoto(userId, file, true, "article-media-public"); set("image", photoUrl(path)); return "Photo लग गई।"; }); }} />
        </label>
        <select className="field" aria-label="किसे भेजें" value={f.audience} onChange={(e) => setF((o) => ({ ...o, audience: e.target.value, target: "" }))}>
          <option value="all">सभी subscribers</option>
          <option value="breaking">Breaking वाले</option>
          <option value="category">एक विषय वाले</option>
          <option value="location">एक इलाके वाले</option>
        </select>
        {targets && (
          <select className="field" aria-label="Target" value={f.target} onChange={(e) => set("target", e.target.value)}>
            <option value="">चुनें…</option>
            {targets.map((o) => <option key={o.id} value={o.id}>{o.name_hi}</option>)}
          </select>
        )}
        <label className="grid gap-1 text-sm">समय (खाली = अभी)<input type="datetime-local" className="field" value={f.at} onChange={(e) => set("at", e.target.value)} /></label>
        {(f.title || f.message) && (
          <div className="rounded-lg border border-line bg-paper p-3 text-sm">
            <p className="text-xs text-muted">LIVE NK NEWS · Preview</p>
            <p className="font-bold">{f.title}</p><p>{f.message}</p>
            {f.image && <img src={f.image} alt="" className="mt-2 rounded" />}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn" disabled={busy || !f.title || !f.message} onClick={test}>Test मुझे भेजें</button>
          <button type="button" className="btn-primary" disabled={busy || !f.title || !f.message} onClick={send}>{f.at ? "Schedule" : "अभी भेजें"}</button>
        </div>
      </section>

      <section>
        <h2 className="text-lg">History</h2>
        <ul className="divide-y divide-line">
          {list.map((c) => (
            <li key={c.id} className="py-3 text-sm">
              <p className="font-semibold">{c.title ?? "खबर की auto notification"}</p>
              <p className="text-xs text-muted">{status[c.status] ?? c.status} · {when(c.scheduled_at)}{c.recipients !== null && ` · ${c.recipients} को`}{c.delivered !== null && ` · पहुँची ${c.delivered}, विफल ${c.failed}, click ${c.clicked}`}</p>
              {c.error && <p className="text-xs text-accent">{c.error}</p>}
              {c.status === "queued" && <button type="button" className="btn mt-1 !min-h-9 text-sm" disabled={busy} onClick={() => confirm("रद्द करें?") && run(async () => { const { error } = await supabase().rpc("push_cancel", { p_id: c.id }); if (error) throw new Error(error.message); return "रद्द हो गई।"; })}>रद्द करें</button>}
            </li>
          ))}
          {!list.length && <li className="py-3 text-sm text-muted">अभी कोई notification नहीं।</li>}
        </ul>
      </section>

      {isSuper && (
        <details className="rounded border border-line bg-white p-4" open={!appId}>
          <summary className="font-semibold">Setup</summary>
          <div className="mt-2 grid gap-2">
            <label className="grid gap-1 text-sm">OneSignal App ID (यह public होता है)<input className="field" value={appId} onChange={(e) => setAppId(e.target.value)} /></label>
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />खबर पहली बार publish होते ही अपने-आप notification भेजें</label>
            <p className="text-xs text-muted">REST API key यहाँ न डालें। वह Supabase → Edge Functions → Secrets में ONESIGNAL_REST_API_KEY नाम से रखें।</p>
            <button type="button" className="btn" disabled={busy} onClick={settings}>Save</button>
          </div>
        </details>
      )}
    </div>
  );
}
