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
          <Link href={`/${lang}/article/${a.slug}`} className="group flex gap-4">
            <div className="min-w-0 flex-1">
            <h3 className="text-xl group-hover:text-accent">{a.headline}</h3>
            {a.summary && <p className="mt-1 text-muted">{a.summary}</p>}
            <time dateTime={a.published_at} className="mt-2 block text-sm text-muted">{formatDate(a.published_at, lang)}</time>
            </div>
            {photo && <img src={photoUrl(photo.object_path)} alt="" loading="lazy" className="h-20 w-28 shrink-0 object-cover" />}
          </Link>
        </li>
        );
      })}
    </ul>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 border-t-2 border-navy pt-2 text-lg">{children}</h2>;
}
