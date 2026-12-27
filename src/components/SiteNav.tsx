"use client";
import Link from "next/link";
import type { Category } from "@/lib/data";
import { text, type Lang } from "@/lib/i18n";

const close = () => document.getElementById("menu")?.hidePopover();

export function MenuButton({ label, className }: { label: string; className?: string }) {
  return <button type="button" popoverTarget="menu" className={className}><span aria-hidden className="block text-xl leading-6">☰</span><span className="sr-only">{label}</span></button>;
}

export function Menu({ lang, categories }: { lang: Lang; categories: Category[] }) {
  const name = (c: Category) => (lang === "hi" ? c.name_hi : c.name_en);
  const row = "block flex-1 px-4 py-3 font-semibold";
  return (
    <div id="menu" popover="auto" className="fixed inset-y-0 left-0 m-0 h-full max-h-none w-72 max-w-[85vw] overflow-y-auto bg-navy text-white backdrop:bg-black/50">
      <div className="flex items-center justify-between border-b border-white/20 px-4 py-3">
        <span className="font-head text-lg">{text[lang].menu}</span>
        <button type="button" onClick={close} aria-label="Close" className="px-2 text-2xl">×</button>
      </div>
      <nav onClick={(e) => (e.target as HTMLElement).closest("a") && close()} className="divide-y divide-white/15">
        <Link href={`/${lang}`} className={row}>{text[lang].home}</Link>
        {categories.filter((c) => !c.parent_id).map((c) => {
          const children = categories.filter((s) => s.parent_id === c.id);
          const href = `/${lang}/category/${c.slug}`;
          if (!children.length) return <Link key={c.id} href={href} className={row}>{name(c)}</Link>;
          return (
            <details key={c.id}>
              <summary className="flex cursor-pointer items-center justify-between px-4 py-3 font-semibold">{name(c)}<span aria-hidden>▾</span></summary>
              <div className="bg-white/10 pl-4">
                <Link href={href} className="block px-4 py-2">{text[lang].all}</Link>
                {children.map((s) => <Link key={s.id} href={`/${lang}/category/${s.slug}`} className="block px-4 py-2">{name(s)}</Link>)}
              </div>
            </details>
          );
        })}
      </nav>
    </div>
  );
}
