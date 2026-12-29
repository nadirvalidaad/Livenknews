"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";

const sections = [["india", "India"], ["up", "UP"], ["world", "World"], ["sports", "Sports"], ["trends", "Trends"]] as const;
type Item = { title: string; link: string; source: string; at: number; traffic?: string };
type Data = { checkedAt: number; failed: string[]; stories: { items: Item[]; sources: number }[] };
const time = (at: number) => (at ? new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "समय अज्ञात");

export function Radar({ onDraft }: { onDraft: (headline: string, notes: string) => void }) {
  const [section, setSection] = useState<string>("india");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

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
      {error && <p role="alert" className="text-accent">{error}</p>}
      {!data && !error && <p role="status" className="text-muted">Loading…</p>}
      {data && <p className="mb-2 text-xs text-muted">जाँचा: {time(data.checkedAt)}{data.failed.length > 0 && ` • नहीं मिला: ${data.failed.join(", ")}`}</p>}
      {data && !data.stories.length && <p className="text-muted">अभी कोई खबर नहीं मिली।</p>}
      <ul className="grid gap-2">
        {data?.stories.map((s) => (
          <li key={s.items[0].link + s.items[0].title} className="border border-line bg-white p-3">
            <p className={`text-xs font-bold ${s.sources > 1 ? "text-[#15803d]" : "text-[#b45309]"}`}>
              {section === "trends" ? `खोज: ${s.items[0].traffic ?? "—"}` : s.sources > 1 ? `${s.sources} स्रोत` : "1 स्रोत • पुष्टि बाकी"}
            </p>
            <p className="font-semibold leading-snug">{s.items[0].title}</p>
            <ul className="mt-1 text-xs text-muted">
              {s.items.map((i) => <li key={i.link}><a href={i.link} target="_blank" rel="noopener noreferrer" className="underline">{i.source}</a> • {time(i.at)}</li>)}
            </ul>
            <button className="btn mt-2 text-sm" onClick={() => onDraft(s.items[0].title, `जाँच के नोट्स (publish से पहले हटाएँ)\n${s.items.map((i) => `${i.source}: ${i.title}\n${i.link}`).join("\n")}`)}>Draft बनाओ</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
