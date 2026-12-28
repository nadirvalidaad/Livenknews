import Link from "next/link";
import type { Article } from "@/lib/data";
import { featured, photoUrl } from "@/lib/media";
import { formatDate, text, type Lang } from "@/lib/i18n";

export function Stories({ items, lang }: { items: Article[] | null; lang: Lang }) {
  if (!items) return <p role="alert" className="border border-line p-6 text-muted">{text[lang].error}</p>;
  if (!items.length) return <p className="border border-line p-6 text-muted">{text[lang].empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => {
        const photo = featured(a.article_media);
        return (
        <li key={a.id} className="py-4">
          <Link href={`/${lang}/article/${a.slug}`} className="group flex items-start gap-4">
            {photo
              ? <img src={photoUrl(photo.object_path)} alt="" loading="lazy" className="aspect-[16/10] w-32 shrink-0 border border-line object-cover sm:w-44" />
              : <span aria-hidden className="grid aspect-[16/10] w-32 shrink-0 place-items-center bg-navy font-head text-white sm:w-44">NK</span>}
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-3 text-lg leading-snug group-hover:text-accent">{a.headline}</h3>
              <time dateTime={a.published_at} className="mt-1 block text-xs text-muted">{formatDate(a.published_at, lang)}</time>
            </div>
          </Link>
        </li>
        );
      })}
    </ul>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-1 flex items-center gap-2 border-b border-line pb-2 text-xl">
      <span aria-hidden className="h-4 w-4 shrink-0 bg-accent [clip-path:polygon(0_0,100%_0,100%_100%)]" />
      {children}
    </h2>
  );
}
