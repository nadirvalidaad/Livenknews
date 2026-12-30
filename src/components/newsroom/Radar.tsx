"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";
import { aiDraft } from "@/lib/draft";
import type { Seed } from "./Editor";

const sections = [["dashboard", "Dashboard"], ["india", "India"], ["up", "UP"], ["world", "World"], ["sports", "Sports"], ["trends", "Trends"]] as const;
type Item = { title: string; link: string; source: string; at: number; traffic?: string };
type Story = { items: Item[]; sources: number; topic: string; priority: number; trending?: string; trend?: string; reason?: string };
type Board = { checkedAt: number; total: number; confirmed: number; coverage: [string, number][]; alerts: Story[]; trends: Item[]; modules: Record<"india" | "up" | "world" | "sports", Story[]> };
type Data = { checkedAt: number; failed?: string[]; stories?: Story[] } & Partial<Omit<Board, "checkedAt">>;
const time = (at: number) => (at ? new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "समय अज्ञात");

type OnDraft = (seed: Seed) => void;

function Card({ story: s, trends, onDraft }: { story: Story; trends?: boolean; onDraft: OnDraft }) {
  const confirmed = s.sources > 1;
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const sources = s.items.map(({ source, title, link }) => ({ source, title, link }));
  async function make(language: "hi" | "en") {
    setBusy(language);
    setError("");
    try {
      onDraft(await aiDraft(sources, language));
    } catch (e) {
      setError((e as Error).message);
      setBusy("");
    }
  }
  return (
    <li className={`rounded border border-l-4 border-line bg-white p-3 ${s.reason ? "border-l-accent" : ""}`}>
      {trends ? <p className="text-xs font-bold text-[#b45309]">खोज: {s.items[0].traffic ?? "—"}</p> : (
        <p className="flex flex-wrap items-center gap-x-2 text-[0.7rem] font-bold uppercase tracking-wide">
          {s.reason && <span className="text-accent">{s.reason}</span>}
          <span className="text-muted">Priority {s.priority}</span>
          <span className={confirmed ? "text-[#15803d]" : "text-[#b45309]"}>{confirmed ? `${s.sources} स्रोत` : "1 स्रोत • पुष्टि बाकी"}</span>
          {s.trend && <span className="text-muted">{s.trend}</span>}
        </p>
      )}
      <p className="mt-1 font-head text-[1.05rem] font-semibold leading-snug">{s.items[0].title}</p>
      {s.trending && <p className="text-xs text-muted">Trending: {s.trending}</p>}
      <details className="mt-2 text-xs text-muted">
        <summary className="cursor-pointer">{s.items[0].source} • {time(s.items[0].at)}{s.items.length > 1 ? ` • और ${s.items.length - 1}` : ""}</summary>
        <ul className="mt-1 grid gap-1">{s.items.map((i) => <li key={i.link}><a href={i.link} target="_blank" rel="noopener noreferrer" className="underline">{i.source}: {i.title}</a></li>)}</ul>
      </details>
      <div className="mt-2 flex flex-wrap gap-2">
        {([["hi", "✨ AI खबर (हिन्दी)"], ["en", "✨ English"]] as const).map(([code, label]) => (
          <button key={code} className="btn !px-3 text-sm" disabled={Boolean(busy)} onClick={() => make(code)}>{busy === code ? "बन रही है…" : label}</button>
        ))}
        <button className="btn !px-3 text-sm" disabled={Boolean(busy)} onClick={() => onDraft({ headline: s.items[0].title, notes: "", sources })}>खुद लिखूँ</button>
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-accent">{error}</p>}
    </li>
  );
}

const Heading = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 border-b-2 border-navy pb-1 text-base">{children}</h2>;

function Dashboard({ data, onDraft, open }: { data: Board; onDraft: OnDraft; open: (section: string) => void }) {
  const list = (stories: Story[]) => <ul className="grid gap-2 md:grid-cols-2">{stories.map((s) => <Card key={s.items[0].link} story={s} onDraft={onDraft} />)}</ul>;
  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-3 divide-x divide-white/15 rounded bg-navy py-3 text-center text-white">
        {([["Headlines", data.total], ["2+ स्रोत", data.confirmed], ["अलर्ट", data.alerts.length]] as const).map(([label, n]) => (
          <div key={label}><dd className="font-head text-2xl">{n}</dd><dt className="text-xs opacity-70">{label} • 24 घंटे</dt></div>
        ))}
      </dl>
      {!data.total && <p className="text-muted">अभी headlines इकट्ठा नहीं हुईं। आधे घंटे बाद देखें।</p>}
      {data.alerts.length > 0 && <section><Heading>अलर्ट</Heading>{list(data.alerts)}</section>}
      {([["india", "India"], ["up", "उत्तर प्रदेश"], ["world", "World"], ["sports", "Sports"]] as const).map(([key, label]) => data.modules[key].length > 0 && (
        <section key={key}>
          <Heading>{label}</Heading>
          {list(data.modules[key])}
          <button className="mt-2 text-sm font-semibold text-accent" onClick={() => open(key)}>सभी देखें →</button>
        </section>
      ))}
      {data.trends.length > 0 && (
        <section>
          <Heading>Google Trends (India)</Heading>
          <ul className="flex flex-wrap gap-2 text-sm">{data.trends.map((t) => <li key={t.title} className="rounded-full border border-line bg-white px-3 py-1">{t.title} <span className="text-xs text-muted">{t.traffic}</span></li>)}</ul>
          <p className="mt-2 text-xs text-muted">Trends सिर्फ़ रुचि बताता है, सच होने का सबूत नहीं।</p>
        </section>
      )}
      <details className="text-xs text-muted">
        <summary className="cursor-pointer font-semibold">Data coverage और score का तरीका</summary>
        <p className="mt-1">{data.coverage.map(([source, n]) => `${source} ${n}`).join(" • ")}</p>
        <p className="mt-1">Priority = स्रोत (हर एक 15) + ताज़गी (20 तक) + सेहत/सुरक्षा (20)। विषय keyword से तय होता है। Viral score और live score का data नहीं है।</p>
      </details>
    </div>
  );
}

export function Radar({ onDraft }: { onDraft: OnDraft }) {
  const [section, setSection] = useState<string>("dashboard");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [topic, setTopic] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    setData(null);
    setError("");
    try {
      const { data: auth } = await supabase().auth.getSession();
      const res = await fetch(`/radar?s=${section}`, { signal, headers: { Authorization: `Bearer ${auth.session?.access_token}` } });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
    } catch (e) {
      if (!signal?.aborted) setError((e as Error).message || "Radar लोड नहीं हुआ।");
    }
  }, [section]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <div className="pb-24">
      <div className="mb-3 flex gap-1 overflow-x-auto">
        {sections.map(([key, label]) => <button key={key} onClick={() => setSection(key)} aria-pressed={section === key} className={`btn shrink-0 !px-3 text-sm ${section === key ? "!bg-navy !text-white" : ""}`}>{label}</button>)}
        <button onClick={() => load()} className="btn ml-auto shrink-0 !px-3 text-sm" aria-label="Refresh">⟳</button>
      </div>
      {section === "trends" && <p className="mb-2 text-sm text-muted">Trends सिर्फ़ लोगों की रुचि बताता है, खबर के सच होने का सबूत नहीं।</p>}
      {data?.stories && section !== "trends" && section !== "sports" && (
        <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic" className="field mb-2">
          <option value="">सभी विषय</option>
          {[...new Set(data.stories!.map((s) => s.topic))].map((t) => <option key={t}>{t}</option>)}
        </select>
      )}
      {data?.stories && section !== "trends" && data.stories.some((s) => s.sources > 1 && s.priority >= 60) && <p role="status" className="mb-2 border-l-4 border-accent bg-white p-2 text-sm font-semibold">🔔 {data.stories!.filter((s) => s.sources > 1 && s.priority >= 60).length} ज़रूरी खबरें ऊपर हैं</p>}
      {section !== "trends" && section !== "dashboard" && <p className="mb-2 text-xs text-muted">Priority = स्रोत (हर एक 15) + ताज़गी (20 तक) + सेहत/सुरक्षा (20)। विषय keyword से तय होता है। Viral score का data नहीं है।</p>}
      {error && <p role="alert" className="text-accent">{error}</p>}
      {!data && !error && <p role="status" className="text-muted">Loading…</p>}
      {data && <p className="mb-2 text-xs text-muted">जाँचा: {time(data.checkedAt)}{data.failed?.length ? ` • नहीं मिला: ${data.failed.join(", ")}` : ""}</p>}
      {data?.stories && !data.stories.length && <p className="text-muted">अभी कोई खबर नहीं मिली।</p>}
      {section === "dashboard" && data?.modules && <Dashboard data={data as Board} onDraft={onDraft} open={setSection} />}
      <ul className="grid gap-2">
        {data?.stories?.filter((s) => !topic || section === "trends" || section === "sports" || s.topic === topic)
          .map((s) => <Card key={s.items[0].link + s.items[0].title} story={s} trends={section === "trends"} onDraft={onDraft} />)}
      </ul>
    </div>
  );
}
