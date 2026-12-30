"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/browser";

async function ask<T>(body: Record<string, unknown>): Promise<T> {
  const { data } = await supabase().auth.getSession();
  const res = await fetch("/ai", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify(body) });
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer) throw new Error(answer?.error ?? "AI is not reachable.");
  return answer as T;
}

const groups = [
  ["लिखें", [["article", "नोट्स से पूरी खबर"]]],
  ["सुधारें", [["improve", "खबर बेहतर करें"], ["intro", "शुरुआत सुधारें"], ["rewrite", "व्याकरण सुधार"], ["translate", "अनुवाद"]]],
  ["तैयार करें", [["headline", "हेडलाइन"], ["summarize", "सारांश"], ["seo", "SEO"], ["caption", "फ़ोटो कैप्शन"]]],
] as const;
type Task = (typeof groups)[number][1][number][0];
type Props = { language: "hi" | "en"; headline: string; text: string; onHeadline: (v: string) => void; onSummary: (v: string) => void; onBody: (v: string) => void; onSeo: (v: string) => void; onCaption: (v: string) => void; onUndo?: () => void };
// These replace the story body; the old one can be restored.
const replacesBody: Task[] = ["article", "improve", "rewrite", "translate"];

export function AiPanel({ language, headline, text, onHeadline, onSummary, onBody, onSeo, onCaption, onUndo }: Props) {
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ task: Task; text: string; provider?: string } | null>(null);

  useEffect(() => {
    if (open && available === null) ask<{ available: boolean }>({ action: "status" }).then((r) => setAvailable(r.available), () => setAvailable(false));
  }, [open, available]);

  async function run(task: Task) {
    setBusy(true);
    setMessage("");
    setResult(null);
    try {
      // Headline help reads the current headline too; corrections and translations get the story only.
      const input = ["article", "improve", "rewrite", "translate", "intro"].includes(task) ? text : `${headline}\n\n${text}`;
      const r = await ask<{ text: string; incomplete?: boolean; provider?: string }>({ action: "run", task, text: input,
        // Translation goes from whatever the text is written in, not from the edition chosen.
        language: task === "translate" ? (/[\u0900-\u097F]/.test(input) ? "hi" : "en") : language });
      setResult({ task, text: r.text, provider: r.provider });
      if (r.incomplete) setMessage("Answer was cut short. Check the end.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied.");
    } catch {
      setMessage("Could not copy. Select the text and copy it.");
    }
  }

  return (
    <section className="rounded border border-line bg-white">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between px-3 font-semibold">
        <span>✨ AI सहायक</span><span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="grid gap-3 border-t border-line p-3">
          {available === false && <p className="text-sm text-muted">AI अभी चालू नहीं है। API जुड़ने के बाद ये बटन काम करेंगे।</p>}
          <p className="text-xs text-muted">पहले नीचे बॉक्स में अपनी जानकारी लिखें (कीबोर्ड के 🎤 से बोलकर भी)। AI नया तथ्य नहीं जोड़ेगा।</p>
          {groups.map(([title, tasks]) => (
            <div key={title} className="grid grid-cols-2 gap-2">
              <p className="col-span-2 text-sm font-semibold">{title}</p>
              {tasks.map(([task, label]) => <button key={task} type="button" className="btn" disabled={!available || busy} onClick={() => run(task)}>{label}</button>)}
            </div>
          ))}
          {onUndo && <button type="button" className="btn" onClick={onUndo}>↩ पुरानी खबर वापस लाएँ</button>}
          {busy && <p role="status" className="text-sm">सोच रहा है…</p>}
          {message && <p role="status" className="text-sm text-accent">{message}</p>}
          {result && (
            <div className="grid gap-2 rounded border border-dashed border-accent p-3">
              <p className="text-xs font-bold uppercase text-accent">AI draft {result.provider && `(${result.provider})`} — इस्तेमाल से पहले जाँचें</p>
              {result.task === "headline" ? (
                result.text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => (
                  <button key={l} type="button" onClick={() => onHeadline(l.slice(0, 200))} className="btn !justify-start text-left">{l}</button>
                ))
              ) : (
                <>
                  <p className="max-h-60 overflow-y-auto whitespace-pre-wrap text-sm">{result.text.split("MISSING:")[0].trim()}</p>
                  {result.text.includes("MISSING:") && <p className="text-sm font-semibold text-accent">जानकारी अधूरी है: {result.text.split("MISSING:")[1].trim()}</p>}
                  {result.task === "summarize"
                    ? <button type="button" className="btn" onClick={() => onSummary(result.text)}>Subheadline में डालें</button>
                    : result.task === "caption"
                      ? <button type="button" className="btn" onClick={() => { onCaption(result.text); setMessage("Caption भर दिया। जाँच लें।"); }}>Caption में डालें</button>
                      : result.task === "seo"
                      ? <button type="button" className="btn" onClick={() => { onSeo(result.text); setMessage("SEO के खाने भर दिए। जाँचकर save करें।"); }}>SEO में डालें</button>
                      : replacesBody.includes(result.task)
                      ? <button type="button" className="btn" onClick={() => { onBody(result.text.split("MISSING:")[0].trim()); setResult(null); }}>खबर में लागू करें</button>
                      : <button type="button" className="btn" onClick={() => copy(result.text)}>Copy</button>}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
