import { Stories } from "@/components/Stories";
import { getArticles } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string; sort?: string }> };

export default async function Search({ params, searchParams }: Props) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const { q = "", sort } = await searchParams;
  const term = String(q).replace(/[,%_()"\\*]/g, " ").trim().slice(0, 80);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-3xl">{t.search}</h1>
      <form className="mb-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={term} aria-label={t.search} required minLength={2} className="min-w-0 flex-1 border border-line bg-white px-3 py-2" />
        <select name="sort" defaultValue={sort} aria-label="Sort" className="border border-line bg-white px-2">
          <option value="new">{t.newest}</option>
          <option value="old">{t.oldest}</option>
        </select>
        <button className="bg-navy px-4 py-2 text-white">{t.search}</button>
      </form>
      {term.length >= 2 && <Stories items={await getArticles(lang, { search: term, oldestFirst: sort === "old" })} lang={lang} />}
    </div>
  );
}
