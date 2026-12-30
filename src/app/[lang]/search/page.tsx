import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, Stories } from "@/components/Stories";
import { getArticles, getCategories } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string; sort?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: text[toLang((await params).lang)].search, robots: { index: false, follow: true } };
}

export default async function Search({ params, searchParams }: Props) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const { q = "", sort } = await searchParams;
  const term = String(q).replace(/[,%_()"\\*]/g, " ").trim().slice(0, 80);
  const found = term.length >= 2 ? await getArticles(lang, { search: term, oldestFirst: sort === "old" }) : undefined;
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{t.search}</PageTitle>
      <form className="mb-6 grid grid-cols-[1fr_auto] gap-2">
        <input name="q" type="search" defaultValue={term} aria-label={t.search} placeholder={t.search} required minLength={2} className="field col-span-2 rounded-full" />
        <select name="sort" defaultValue={sort} aria-label="Sort" className="field">
          <option value="new">{t.newest}</option>
          <option value="old">{t.oldest}</option>
        </select>
        <button className="btn-primary">{t.search}</button>
      </form>
      {found === undefined ? (
        <ul className="flex flex-wrap gap-2">
          {categories.filter((c) => !c.parent_id).map((c) => <li key={c.id}><Link href={`/${lang}/category/${c.slug}`} className="block rounded-full border border-line bg-white px-3.5 py-1.5 text-sm">{lang === "hi" ? c.name_hi : c.name_en}</Link></li>)}
        </ul>
      ) : (
        <>
          {found && found.length > 0 && <p className="text-sm text-muted">{found.length} {t.results}</p>}
          <Stories items={found} lang={lang} categories={categories} />
        </>
      )}
    </div>
  );
}
