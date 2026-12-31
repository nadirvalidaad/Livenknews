"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";

/** Short pieces, because some browsers stop speaking a long text part way through. */
function pieces(text: string) {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[।.?!\n])\s+/)) {
    for (const part of sentence.match(/[\s\S]{1,180}(?=\s|$)|[\s\S]{1,180}/g) ?? []) if (part.trim()) out.push(part.trim());
  }
  return out;
}

/** Reads the story with the phone's own voice: free, and nothing is sent anywhere. */
export function Listen({ lang, text }: { lang: Lang; text: string }) {
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setReady("speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);
  if (!ready) return null;
  function toggle() {
    speechSynthesis.cancel();
    if (on) return setOn(false);
    const code = lang === "hi" ? "hi-IN" : "en-IN";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === code);
    const list = pieces(text);
    list.forEach((piece, i) => {
      const u = new SpeechSynthesisUtterance(piece);
      u.lang = code;
      if (voice) u.voice = voice;
      if (i === list.length - 1) u.onend = () => setOn(false);
      u.onerror = (e) => { if (e.error !== "canceled" && e.error !== "interrupted") setOn(false); };
      speechSynthesis.speak(u);
    });
    setOn(true);
  }
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className={on ? "btn-primary" : "btn"}>
      {on ? (lang === "hi" ? "⏹ रोकें" : "⏹ Stop") : (lang === "hi" ? "🔊 खबर सुनो" : "🔊 Listen")}
    </button>
  );
}
