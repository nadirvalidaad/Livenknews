"use client";
import { shortPath } from "@/lib/share";
import { useState } from "react";
import { photoUrl, featured } from "@/lib/media";
import type { Draft, Option } from "./Editor";

const STATUS: Record<string, string> = { draft: "text-[#b45309]", published: "text-[#15803d]", submitted: "text-[#1d4ed8]" };
const label = (s: string) => s === "submitted" ? "In review" : s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
const day = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));
// First visible character, keeping Hindi letters and their matras together.
const initial = (s: string) => new Intl.Segmenter("hi").segment(s.trim())[Symbol.iterator]().next().value?.segment ?? "?";

type Props = {
  articles: Draft[]; categories: Option[]; authors: Record<string, string>;
  loading: boolean; showAuthor: boolean; onOpen: (a: Draft) => void; onNew: () => void;
};

export function ArticleList({ articles, categories, authors, loading, showAuthor, onOpen, onNew }: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const needle = query.trim().toLowerCase();
  const statuses = [...new Set(articles.map((a) => a.status))];
  const active = statuses.includes(status) ? status : "";
  const shown = articles.filter((a) => (!active || a.status === active) && a.headline.toLowerCase().includes(needle));

  async function share(a: Draft) {
    const url = `${location.origin}${shortPath(a.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: a.headline, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied");
      }
    } catch {
      // Closing the share sheet is not an error.
    }
  }

  return (
    <div className="pb-24">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search posts / खबर खोजें" aria-label="Search posts" className="field rounded-full" />
      <div className="my-3 flex items-center justify-between gap-3 text-sm">
        <select value={active} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="bg-transparent py-2 font-semibold">
          <option value="">All ({articles.length})</option>
          {statuses.map((s) => <option key={s} value={s}>{label(s)} ({articles.filter((a) => a.status === s).length})</option>)}
        </select>
        <span role="status" className="text-muted">{note}</span>
      </div>
      {!shown.length && <p className="text-muted">{loading ? "Loading…" : articles.length ? "Nothing matches." : "No articles yet. Tap + to write one."}</p>}
      <ul className="grid gap-2">
        {shown.map((a) => {
          const photo = featured(a.article_media);
          const category = categories.find((c) => c.id === a.category_id);
          return (
            <li key={a.id} className="flex border border-line bg-white">
              <button onClick={() => onOpen(a)} className="flex min-w-0 flex-1 gap-3 p-3 text-left">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl(photo.object_path)} alt="" loading="lazy" className="h-16 w-16 shrink-0 object-cover" />
                ) : (
                  <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center border border-line font-head text-2xl text-muted">{initial(a.headline)}</span>
                )}
                <span className="min-w-0">
                  <span className="line-clamp-2 font-semibold leading-snug">{a.headline}</span>
                  <span className="mt-1 block text-xs text-muted">
                    <span className={`font-semibold ${STATUS[a.status] ?? ""}`}>{label(a.status)}</span>
                    {" • "}{day((a.status === "published" && a.published_at) || a.updated_at)}{" • "}{a.language_code.toUpperCase()}
                    {showAuthor && authors[a.author_id] ? ` • ${authors[a.author_id]}` : ""}
                  </span>
                  {category && <span className="mt-1 inline-block rounded-full border border-line px-2 text-xs text-muted">{a.language_code === "hi" ? category.name_hi : category.name_en}</span>}
                </span>
              </button>
              {a.status === "published" && (
                <button onClick={() => share(a)} aria-label={`Share: ${a.headline}`} className="shrink-0 self-stretch px-3 text-muted">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" /></svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button onClick={onNew} aria-label="New article" className="fixed bottom-6 right-5 grid h-14 w-14 place-items-center rounded-full bg-accent text-3xl text-white shadow-lg">+</button>
    </div>
  );
}
