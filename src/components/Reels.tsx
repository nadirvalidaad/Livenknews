"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Article, Category } from "@/lib/data";
import { text, timeAgo, type Lang } from "@/lib/i18n";
import { featured, photoUrl } from "@/lib/media";
import { shortPath } from "@/lib/share";
import { Logo } from "./Logo";
import { useFeed } from "./useFeed";

/** One story per screen; swipe up for the next, until every published story has been shown. */
export function Reels({ lang, first, categories }: { lang: Lang; first: Article[]; categories: Category[] }) {
  const { items, state, more } = useFeed(lang, first.length, first, first.length < 10);
  const end = useRef<HTMLDivElement>(null);
  const load = useRef(more);
  load.current = more;
  const t = text[lang];
  useEffect(() => {
    if (state !== "" || !end.current) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && void load.current(), { root: end.current.parentElement, rootMargin: "200% 0px" });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [state, items.length]);
  async function share(a: Article) {
    const url = `${location.origin}${shortPath(a.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: a.headline, url });
      else {
        await navigator.clipboard.writeText(url);
        alert(t.copied);
      }
    } catch {}
  }
  return (
    <div className="fixed inset-x-0 top-0 z-30 snap-y snap-mandatory overflow-y-auto bg-white bottom-[calc(3.25rem+env(safe-area-inset-bottom))] md:bottom-0">
      {!items.length && <p className="grid h-full place-items-center text-muted">{t.empty}</p>}
      {items.map((a) => {
        const photo = featured(a.article_media);
        const c = categories.find((x) => x.id === a.category_id);
        return (
          <article key={a.id} className="mx-auto flex h-full max-w-lg snap-start snap-always flex-col overflow-hidden">
            <div className="relative h-[45%] shrink-0 bg-navy">
              {photo ? <img src={photoUrl(photo.object_path)} alt={photo.alt_text ?? ""} loading="lazy" className="h-full w-full object-cover" />
                : <div className="grid h-full place-items-center"><Logo className="h-24" /></div>}
              <Link href={`/${lang}`} aria-label={t.home} className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1.5 text-sm font-bold text-white">‹ {t.home}</Link>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2 p-4">
              <p className="text-xs text-muted">{c && <b className="text-accent">{lang === "hi" ? c.name_hi : c.name_en} · </b>}{timeAgo(a.published_at, lang)}</p>
              <h2 className="line-clamp-4 text-xl leading-snug">{a.headline}</h2>
              <p className="min-h-0 flex-1 overflow-hidden text-muted">{a.summary && <span className="block font-semibold text-ink">{a.summary}</span>}{a.content_text}</p>
              <div className="flex gap-2">
                <Link href={`/${lang}/article/${a.slug}`} className="btn flex-1 justify-center !bg-accent font-bold !text-white">{t.readFull}</Link>
                <button type="button" onClick={() => share(a)} className="btn">{t.share}</button>
              </div>
            </div>
          </article>
        );
      })}
      <div ref={end} className="snap-start py-3 text-center text-sm text-muted">
        {state === "failed" ? <button type="button" onClick={more} className="btn">{t.retry}</button> : state === "done" ? (items.length ? "✓" : "") : "…"}
      </div>
    </div>
  );
}
