"use client";
import { useState } from "react";
import { drawGreeting, shareImage, type Greeting } from "@/lib/card";

const kinds = {
  shok: { label: "शोक संदेश", title: "भावपूर्ण श्रद्धांजलि", message: "ईश्वर दिवंगत आत्मा को शांति दे और परिवार को यह दुख सहने की शक्ति दे।" },
  badhai: { label: "बधाई संदेश", title: "हार्दिक बधाई", message: "आपको ढेर सारी शुभकामनाएँ। आप यूँ ही आगे बढ़ते रहें।" },
} as const;

/** Staff only: a card carrying our logo must not be something anyone can make. */
export function Cards() {
  const [v, setV] = useState<Greeting>({ kind: "shok", title: kinds.shok.title, name: "", message: kinds.shok.message, from: "" });
  const [preview, setPreview] = useState<{ url: string; blob: Blob } | null>(null);
  const [error, setError] = useState("");
  const set = (patch: Partial<Greeting>) => { setV((old) => ({ ...old, ...patch })); setPreview(null); };

  async function make() {
    if (!v.name.trim()) return setError("नाम लिखें।");
    setError("");
    try {
      const blob = await drawGreeting(v);
      setPreview({ url: URL.createObjectURL(blob), blob });
    } catch {
      setError("Card नहीं बन पाया।");
    }
  }

  return (
    <form className="mx-auto grid max-w-md gap-3" onSubmit={(e) => { e.preventDefault(); void make(); }}>
      <div className="grid grid-cols-2 gap-2">
        {(["shok", "badhai"] as const).map((k) => <button key={k} type="button" className={v.kind === k ? "btn-primary" : "btn"} aria-pressed={v.kind === k} onClick={() => set({ kind: k, title: kinds[k].title, message: kinds[k].message })}>{kinds[k].label}</button>)}
      </div>
      <label className="grid gap-1 text-sm">शीर्षक<input className="field" maxLength={40} value={v.title} onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">नाम<input className="field" maxLength={50} value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="किसके लिए" /></label>
      <label className="grid gap-1 text-sm">संदेश<textarea className="field" rows={3} maxLength={220} value={v.message} onChange={(e) => set({ message: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">सौजन्य से (optional)<input className="field" maxLength={60} value={v.from} onChange={(e) => set({ from: e.target.value })} placeholder="भेजने वाले का नाम, गाँव" /></label>
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <button type="submit" className="btn-primary !border-accent !bg-accent">Card बनाएँ</button>
      {preview && (
        <>
          <img src={preview.url} alt="Card preview" className="w-full rounded border border-line" />
          <button type="button" className="btn" onClick={() => void shareImage(preview.blob, "live-nk-news-card.jpg")}>Share / Download</button>
        </>
      )}
    </form>
  );
}
