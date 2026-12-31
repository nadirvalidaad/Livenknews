import Link from "next/link";
import type { Article, Category } from "@/lib/data";
import { featured, hasSmall, photoSet, photoUrl, smallPath } from "@/lib/media";
import { text, timeAgo, type Lang } from "@/lib/i18n";
import { Mark } from "./Logo";

export function Thumb({ a, className, eager }: { a: Article; className: string; eager?: boolean }) {
  const photo = featured(a.article_media);
  return photo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={photoUrl(eager || !hasSmall(photo.object_path) ? photo.object_path : smallPath(photo.object_path))} srcSet={eager ? photoSet(photo.object_path) : undefined} sizes={eager ? "(min-width: 768px) 768px, 100vw" : undefined} fetchPriority={eager ? "high" : undefined} alt={photo.alt_text ?? ""} loading={eager ? "eager" : "lazy"} className={`bg-line object-cover ${className}`} />
    : <span aria-hidden className={`grid place-items-center bg-navy ${className}`}><Mark className="w-2/5 max-w-24 opacity-90" /></span>;
}

export function Meta({ a, lang, categories }: { a: Article; lang: Lang; categories?: Category[] }) {
  const c = categories?.find((x) => x.id === a.category_id);
  return (
    <p className="mt-1.5 text-xs text-muted">
      {c && <span className="font-bold text-accent">{lang === "hi" ? c.name_hi : c.name_en} · </span>}
      <time dateTime={a.published_at}>{timeAgo(a.published_at, lang)}</time>
    </p>
  );
}

export function Notice({ children, alert }: { children: React.ReactNode; alert?: boolean }) {
  return (
    <div role={alert ? "alert" : undefined} className="grid justify-items-center gap-3 rounded border border-dashed border-line bg-white px-6 py-10 text-center text-muted">
      <Mark className="h-8 opacity-30 grayscale" />
      <p>{children}</p>
    </div>
  );
}

export function Stories({ items, lang, categories }: { items: Article[] | null; lang: Lang; categories?: Category[] }) {
  if (!items) return <Notice alert>{text[lang].error}</Notice>;
  if (!items.length) return <Notice>{text[lang].empty}</Notice>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a.id}>
          <Link href={`/${lang}/article/${a.slug}`} className="group flex items-start gap-3.5 py-3.5">
            <Thumb a={a} className="aspect-[4/3] w-28 shrink-0 rounded sm:w-44" />
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-3 text-[1.05rem] leading-snug group-hover:text-accent sm:text-xl">{a.headline}</h3>
              <Meta a={a} lang={lang} categories={categories} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SectionTitle({ children, href, more }: { children: React.ReactNode; href?: string; more?: string }) {
  return (
    <div className="mb-1 flex items-end justify-between gap-3 border-b-2 border-navy">
      <h2 className="-mb-0.5 border-b-[5px] border-accent pb-1.5 text-xl">{children}</h2>
      {href && <Link href={href} className="pb-2 text-sm font-semibold text-accent">{more} ›</Link>}
    </div>
  );
}

export function PageTitle({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <header className="mb-5 border-l-[6px] border-accent pl-3">
      <h1 className="text-3xl">{children}</h1>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
    </header>
  );
}
