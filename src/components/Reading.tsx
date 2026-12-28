"use client";
import { useEffect, useState } from "react";
import { text, type Lang } from "@/lib/i18n";

/** Reading progress bar along the top of the screen. */
export function Progress() {
  const [done, setDone] = useState(0);
  useEffect(() => {
    const update = () => {
      const el = document.getElementById("story");
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      setDone(Math.min(1, Math.max(0, -top / Math.max(1, height - innerHeight))));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return <div aria-hidden className="fixed inset-x-0 top-0 z-30 h-1 origin-left bg-accent" style={{ transform: `scaleX(${done})` }} />;
}

export function TextSize({ lang }: { lang: Lang }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    try { setScale(Number(localStorage.getItem("nk-scale")) || 1); } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--reading-scale", String(scale));
  }, [scale]);
  function change(by: number) {
    const next = Math.min(1.4, Math.max(0.9, Math.round((scale + by) * 10) / 10));
    setScale(next);
    try { localStorage.setItem("nk-scale", String(next)); } catch {}
  }
  return (
    <div role="group" aria-label={text[lang].textSize} className="flex">
      <button type="button" onClick={() => change(-0.1)} disabled={scale <= 0.9} aria-label={text[lang].smaller} className="btn !rounded-r-none !px-3 text-sm">A−</button>
      <button type="button" onClick={() => change(0.1)} disabled={scale >= 1.4} aria-label={text[lang].bigger} className="btn -ml-px !rounded-l-none !px-3 text-lg">A+</button>
    </div>
  );
}
