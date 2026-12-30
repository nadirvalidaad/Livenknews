"use client";
import { useState } from "react";
import { aiCompose, type Composed } from "@/lib/draft";

/** कच्ची जानकारी से पूरी खबर। कुछ भी save या publish नहीं होता। */
export function RawStory({ language, categories, onFill }: { language: "hi" | "en"; categories: string[]; onFill: (c: Composed, raw: string) => void }) {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [missing, setMissing] = useState("");

  async function run() {
    if (raw.trim().length < 40) return setMessage("थोड़ी और जानकारी लिखें: क्या हुआ, कहाँ, कब, कौन।");
    setBusy(true);
    setMessage("");
    setMissing("");
    try {
      const story = await aiCompose(raw.trim(), language, categories);
      onFill(story, raw);
      setMissing(story.missing ?? "");
      setMessage("खबर भर दी गई है। पढ़कर तथ्य जाँचें, Category और Location देखें, फिर Publish करें।");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-2 rounded border-2 border-navy bg-white p-3">
      <h2 className="font-semibold">✨ कच्ची जानकारी से पूरी खबर</h2>
      <textarea className="field" rows={5} maxLength={8000} value={raw} onChange={(e) => setRaw(e.target.value)}
        placeholder="जैसे भी पता हो वैसे लिखें या कीबोर्ड के 🎤 से बोलें: क्या हुआ, कहाँ, कब, कौन-कौन, किसने बताया…" />
      <button type="button" className="btn-primary" disabled={busy} onClick={run}>{busy ? "खबर बन रही है… (1 मिनट तक)" : "पूरी खबर बनाएँ"}</button>
      {message && <p role="status" className="text-sm">{message}</p>}
      {missing && <p className="text-sm font-semibold text-accent">और डालें तो खबर पूरी होगी: {missing}</p>}
    </section>
  );
}
