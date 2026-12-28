"use client";
import type { Category } from "@/lib/data";
import { text, type Lang } from "@/lib/i18n";
import { Stories } from "./Stories";
import { useFeed } from "./useFeed";

export function LoadMore({ lang, start, categories }: { lang: Lang; start: number; categories: Category[] }) {
  const { items, state, more } = useFeed(lang, start);
  const t = text[lang];
  return (
    <div className="mt-2">
      {items.length > 0 && <div className="border-t border-line"><Stories items={items} lang={lang} categories={categories} /></div>}
      {state !== "done" && (
        <button type="button" onClick={more} disabled={state === "busy"} className="btn mt-3 w-full !border-accent font-bold text-accent">
          {state === "busy" ? "…" : state === "failed" ? t.retry : lang === "hi" ? "और दिखाएँ" : "Show more"}
        </button>
      )}
    </div>
  );
}
