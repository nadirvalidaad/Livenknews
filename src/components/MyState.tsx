"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Place } from "@/lib/data";
import { text, type Lang } from "@/lib/i18n";
import { Icon } from "./Icons";

// Stored only on this device; no account or tracking.
const KEY = "nk-state";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const href = (lang: Lang, s: Place) => `/${lang}/location/${lang === "hi" ? s.slug_hi : s.slug_en}`;
const name = (lang: Lang, s: Place) => (lang === "hi" ? s.name_hi : s.name_en);

export function MyStateBanner({ lang, states }: { lang: Lang; states: Place[] }) {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(read()), []);
  const state = states.find((s) => s.id === id);
  if (!state) return null;
  return (
    <Link href={href(lang, state)} className="mb-4 flex items-center gap-2 rounded border border-line bg-white px-4 py-3 font-semibold">
      <Icon name="pin" className="h-5 w-5 text-accent" />
      <span className="flex-1">{text[lang].myState}: {name(lang, state)}</span>
      <Icon name="chevron" className="h-4 w-4 text-muted" />
    </Link>
  );
}

export function StateList({ lang, states }: { lang: Lang; states: Place[] }) {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(read()), []);
  function pick(next: string | null) {
    setId(next);
    try { if (next) localStorage.setItem(KEY, next); else localStorage.removeItem(KEY); } catch {}
  }
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {states.map((s) => (
        <li key={s.id} className={`flex items-center rounded border bg-white ${s.id === id ? "border-accent" : "border-line"}`}>
          <Link href={href(lang, s)} className="min-w-0 flex-1 px-4 py-3 font-semibold">{name(lang, s)}</Link>
          <button type="button" aria-pressed={s.id === id} aria-label={`${text[lang].setState}: ${name(lang, s)}`} onClick={() => pick(s.id === id ? null : s.id)} className={`p-3 ${s.id === id ? "text-accent" : "text-muted"}`}>
            <Icon name="star" filled={s.id === id} />
          </button>
        </li>
      ))}
    </ul>
  );
}
