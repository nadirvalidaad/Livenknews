"use client";
import Link from "next/link";
import type { Category } from "@/lib/data";
import { text, type Lang } from "@/lib/i18n";
import { Icon } from "./Icons";
import { Logo } from "./Logo";

const close = () => document.getElementById("menu")?.hidePopover();

export function MenuButton({ label, className, showLabel }: { label: string; className?: string; showLabel?: boolean }) {
  return (
    <button type="button" popoverTarget="menu" className={className}>
      <Icon name="menu" className={showLabel ? "h-5 w-5" : "h-6 w-6"} />
      <span className={showLabel ? "" : "sr-only"}>{label}</span>
    </button>
  );
}

export function Menu({ lang, categories }: { lang: Lang; categories: Category[] }) {
  const t = text[lang];
  const name = (c: Category) => (lang === "hi" ? c.name_hi : c.name_en);
  const row = "flex w-full items-center justify-between px-5 py-3.5 font-semibold";
  return (
    <div id="menu" popover="auto" className="fixed inset-y-0 left-0 m-0 h-full max-h-none w-80 max-w-[86vw] overflow-y-auto bg-white text-ink shadow-2xl backdrop:bg-navy/60">
      <div className="flex items-center justify-between border-b-4 border-accent bg-navy px-4 py-3">
        <Logo />
        <button type="button" onClick={close} aria-label={t.close} className="p-2 text-white"><Icon name="close" className="h-6 w-6" /></button>
      </div>
      <nav onClick={(e) => (e.target as HTMLElement).closest("a") && close()} className="divide-y divide-line">
        {([["", t.home], ["/latest", t.latest], ["/reels", "Reels"], ["/states", t.statesShort], ["/team", t.team], ["/saved", t.saved], ["/search", t.search]] as const).map(([path, label]) => (
          <Link key={path} href={`/${lang}${path}`} className={row}>{label}<Icon name="chevron" className="h-4 w-4 text-muted" /></Link>
        ))}
        <p className="bg-paper px-5 py-2 text-xs font-bold uppercase tracking-wider text-accent">{t.sections}</p>
        {categories.filter((c) => !c.parent_id).map((c) => {
          const children = categories.filter((s) => s.parent_id === c.id);
          const href = `/${lang}/category/${c.slug}`;
          if (!children.length) return <Link key={c.id} href={href} className={row}>{name(c)}</Link>;
          return (
            <details key={c.id} className="group">
              <summary className={`${row} list-none`}>{name(c)}<Icon name="chevron" className="h-4 w-4 text-muted transition-transform group-open:rotate-90" /></summary>
              <div className="bg-paper pl-4">
                <Link href={href} className="block px-5 py-2.5">{t.all}</Link>
                {children.map((s) => <Link key={s.id} href={`/${lang}/category/${s.slug}`} className="block px-5 py-2.5">{name(s)}</Link>)}
              </div>
            </details>
          );
        })}
      </nav>
    </div>
  );
}
