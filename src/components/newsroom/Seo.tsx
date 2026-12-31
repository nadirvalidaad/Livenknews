"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";
import { Keywords } from "./Keywords";
import { Monitor } from "./Monitor";

// Super Admin only; RLS enforces it. केवल असली data, कोई अनुमानित आँकड़ा नहीं।
type Row = { dimension: string; key: string; clicks: number; impressions: number; position: number };
type Finding = { article_id: string; code: string; articles: { headline: string; language_code: string } | null };

const labels: Record<string, string> = {
  no_seo_title: "SEO title नहीं", long_title: "Title लंबा (70+)", no_description: "Description नहीं", long_description: "Description लंबा (170+)",
  no_keywords: "Keywords नहीं", no_image: "Main photo नहीं", no_alt: "Photo का alt text नहीं", short_text: "खबर बहुत छोटी", no_other_language: "दूसरी भाषा में नहीं",
};

export function Seo({ onOpen }: { onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [run, setRun] = useState<{ id: number; run_at: string; articles: number } | null>(null);
  const [gsc, setGsc] = useState("जाँच हो रही है…");
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const db = supabase();
    const [g, r] = await Promise.all([
      db.from("seo_gsc_daily").select("dimension,key,clicks,impressions,position").limit(200),
      db.from("seo_audit_runs").select("id,run_at,articles").order("id", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (g.error || r.error) return setError((g.error ?? r.error)!.message);
    setRows(g.data ?? []);
    setRun(r.data);
    if (!r.data) return;
    const f = await db.from("seo_findings").select("article_id,code,articles(headline,language_code)").eq("run_id", r.data.id).limit(1000);
    if (f.error) return setError(f.error.message);
    setFindings((f.data ?? []) as unknown as Finding[]);
  }, []);

  const sync = useCallback(async () => {
    const { data, error } = await supabase().functions.invoke("seo-sync");
    setConnected(data?.status === "connected");
    setGsc(error ? "Error: server से जवाब नहीं मिला" : data.status === "connected" ? "Connected" : data.status === "disconnected" ? "Disconnected: Google service account अभी नहीं जोड़ा" : `Error: ${data.message}`);
    await load();
  }, [load]);

  useEffect(() => {
    void sync();
  }, [sync]);

  async function audit() {
    setBusy(true);
    const { error } = await supabase().rpc("seo_run_audit");
    setError(error?.message ?? "");
    await load();
    setBusy(false);
  }

  const days = rows.filter((r) => r.dimension === "date");
  const clicks = days.reduce((n, r) => n + r.clicks, 0);
  const impressions = days.reduce((n, r) => n + r.impressions, 0);
  const position = impressions ? days.reduce((n, r) => n + r.position * r.impressions, 0) / impressions : 0;
  const byArticle = [...new Set(findings.map((f) => f.article_id))].map((id) => findings.filter((f) => f.article_id === id));

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="text-accent">{error}</p>}
      <Monitor />
      <section className="rounded border border-line bg-white p-4">
        <h2 className="text-lg">Google Search · पिछले 28 दिन</h2>
        <p className="text-sm text-muted">{gsc}</p>
        {connected && !days.length && <p className="mt-2 text-sm">Google के पास अभी इस site का कोई data नहीं है।</p>}
        {days.length > 0 && (
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["Clicks", clicks], ["Impressions", impressions], ["औसत position", position.toFixed(1)]].map(([k, v]) => (
              <div key={k} className="border-t-2 border-navy pt-2"><dd className="text-xl font-bold">{v}</dd><dt className="text-xs text-muted">{k}</dt></div>
            ))}
          </dl>
        )}
        {([["query", "क्या search हुआ"], ["page", "कौन से page दिखे"]] as const).map(([d, title]) => rows.some((r) => r.dimension === d) && (
          <div key={d} className="mt-4">
            <h3 className="text-sm font-bold">{title}</h3>
            <ul className="divide-y divide-line text-sm">
              {rows.filter((r) => r.dimension === d).sort((a, b) => b.impressions - a.impressions).slice(0, 10).map((r) => (
                <li key={r.key} className="flex justify-between gap-3 py-2"><span className="min-w-0 break-all">{r.key}</span><span className="shrink-0 text-muted">{r.clicks} / {r.impressions}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="rounded border border-line bg-white p-4">
        <h2 className="text-lg">खबरों की SEO जाँच</h2>
        <p className="mb-3 text-sm text-muted">{run ? `${new Date(run.run_at).toLocaleString("hi-IN")} · ${run.articles} published खबरें · ${byArticle.length} में सुधार चाहिए` : "अभी जाँच नहीं हुई"}</p>
        <button type="button" onClick={audit} disabled={busy} className="btn w-full">{busy ? "जाँच हो रही है…" : "अभी जाँच करें"}</button>
        <ul className="divide-y divide-line">
          {byArticle.map((list) => (
            <li key={list[0].article_id} className="py-3">
              <button type="button" onClick={() => onOpen(list[0].article_id)} className="text-left font-semibold">{list[0].articles?.headline ?? "खबर"}</button>
              <p className="text-xs text-muted">{list[0].articles?.language_code === "hi" ? "हिन्दी" : "English"} · {list.map((f) => labels[f.code] ?? f.code).join(", ")}</p>
            </li>
          ))}
        </ul>
      </section>
      <Keywords queries={rows.filter((r) => r.dimension === "query")} onOpen={onOpen} />
      <p className="text-xs text-muted">अभी उपलब्ध नहीं: PageSpeed, Analytics, Bing, Trends, competitors. Keyword search volume और backlinks का कोई free source नहीं है।</p>
    </div>
  );
}
