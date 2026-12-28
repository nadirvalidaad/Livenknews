"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { text, type Lang } from "@/lib/i18n";
import { Icon } from "./Icons";
import { Mark } from "./Logo";

// Saved stories live only in this browser.
type Item = { slug: string; title: string; lang: Lang };
const KEY = "nk-saved";
function read(): Item[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
function write(list: Item[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100))); } catch {}
}
const same = (a: Item, b: { slug: string; lang: Lang }) => a.slug === b.slug && a.lang === b.lang;

export function SaveButton({ slug, title, lang }: Item) {
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(read().some((i) => same(i, { slug, lang }))), [slug, lang]);
  function toggle() {
    const rest = read().filter((i) => !same(i, { slug, lang }));
    write(saved ? rest : [{ slug, title, lang }, ...rest]);
    setSaved(!saved);
  }
  return (
    <button type="button" aria-pressed={saved} onClick={toggle} className={saved ? "btn-primary" : "btn"}>
      <Icon name="bookmark" filled={saved} className="h-4 w-4" />{saved ? text[lang].isSaved : text[lang].save}
    </button>
  );
}

export function SavedList({ lang }: { lang: Lang }) {
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => setItems(read()), []);
  if (!items) return null;
  const mine = items.filter((i) => i.lang === lang);
  if (!mine.length)
    return (
      <div className="grid justify-items-center gap-4 rounded border border-dashed border-line bg-white px-6 py-10 text-center text-muted">
        <Mark className="h-8 opacity-30 grayscale" />
        <p>{text[lang].noSaved}</p>
        <Link href={`/${lang}/latest`} className="btn-primary">{text[lang].latest}</Link>
      </div>
    );
  function remove(item: Item) {
    const next = items!.filter((i) => !same(i, item));
    write(next);
    setItems(next);
  }
  return (
    <ul className="divide-y divide-line">
      {mine.map((i) => (
        <li key={i.slug} className="flex items-center gap-3 py-3">
          <Link href={`/${lang}/article/${i.slug}`} className="min-w-0 flex-1 font-head text-lg font-bold">{i.title}</Link>
          <button type="button" onClick={() => remove(i)} aria-label={`${text[lang].remove}: ${i.title}`} className="p-3 text-muted"><Icon name="close" /></button>
        </li>
      ))}
    </ul>
  );
}
