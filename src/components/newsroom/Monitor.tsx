"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/browser";

// Real checks only: our own pages, and failures recorded by the database. RLS limits it to Super Admin.
type Line = { ok: boolean; label: string };
const since = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();

async function page(path: string, label: string): Promise<Line> {
  try {
    const res = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    return { ok: res.ok, label: res.ok ? `${label} खुल रहा है` : `${label} नहीं खुल रहा (${res.status})` };
  } catch {
    return { ok: false, label: `${label} से जवाब नहीं` };
  }
}

async function checks(): Promise<Line[]> {
  const db = supabase();
  const count = (table: "ai_jobs" | "push_campaigns", days: number) =>
    db.from(table).select("id", { count: "exact", head: true }).eq("status", "failed").gte("created_at", since(days * 24));
  const [pages, push, ai, audit] = await Promise.all([
    Promise.all([page("/hi", "Homepage"), page("/sitemap.xml", "Sitemap"), page("/news-sitemap.xml", "News sitemap"), page("/robots.txt", "robots.txt")]),
    count("push_campaigns", 7),
    count("ai_jobs", 1),
    db.from("seo_audit_runs").select("run_at").order("id", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const failures = (r: { error: unknown; count: number | null }, name: string, period: string): Line =>
    r.error ? { ok: false, label: `${name}: जाँच नहीं हो पाई` } : { ok: !r.count, label: r.count ? `${name}: ${period} में ${r.count} fail` : `${name}: कोई fail नहीं (${period})` };
  return [
    ...pages,
    failures(push, "Notification", "7 दिन"),
    failures(ai, "AI", "24 घंटे"),
    { ok: Boolean(audit.data && audit.data.run_at >= since(26)), label: audit.data ? `पिछली SEO जाँच: ${new Date(audit.data.run_at).toLocaleString("hi-IN", { timeZone: "Asia/Kolkata" })}` : "SEO जाँच अभी नहीं हुई" },
  ];
}

export function Monitor() {
  const [lines, setLines] = useState<Line[] | null>(null);
  useEffect(() => { void checks().then(setLines); }, []);
  const bad = lines?.filter((l) => !l.ok).length ?? 0;
  return (
    <section className="rounded border border-line bg-white p-4">
      <h2 className="text-lg">निगरानी</h2>
      <p className={`text-sm ${bad ? "font-semibold text-accent" : "text-muted"}`}>{!lines ? "जाँच हो रही है…" : bad ? `${bad} चीज़ पर ध्यान दें` : "सब ठीक है"}</p>
      <ul className="mt-2 grid gap-1 text-sm">
        {lines?.map((l) => <li key={l.label} className={l.ok ? "text-muted" : "font-semibold text-accent"}>{l.ok ? "✓" : "✕"} {l.label}</li>)}
      </ul>
    </section>
  );
}
