import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageTitle, Stories } from "@/components/Stories";
import { getArticles, getCategories } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";
import { alternates, both, langsWithStories } from "@/lib/seo";

type Props = { params: Promise<{ lang: string; slug: string }> };

async function load(params: Props["params"]) {
  const p = await params;
  const lang = toLang(p.lang);
  const all = await getCategories();
  const category = all.find((c) => c.slug === decodeURIComponent(p.slug));
  if (!category) notFound();
  return { lang, all, category, name: lang === "hi" ? category.name_hi : category.name_en };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, category, name } = await load(params);
  const all = await getCategories();
  const found = await langsWithStories([category.id, ...all.filter((c) => c.parent_id === category.id).map((c) => c.id)]);
  const path = `/category/${category.slug}`;
  return {
    title: name,
    description: lang === "hi" ? `${name} की ताज़ा खबरें, LIVE NK NEWS पर।` : `Latest ${name} news on LIVE NK NEWS.`,
    alternates: alternates(lang, found?.length ? Object.fromEntries(found.map((l) => [l, path])) : both(path)),
    ...(found && !found.includes(lang) && { robots: { index: false, follow: true } }),
  };
}

export default async function CategoryPage({ params }: Props) {
  const { lang, all, category, name } = await load(params);
  const ids = [category.id, ...all.filter((c) => c.parent_id === category.id).map((c) => c.id)];
  const parent = all.find((c) => c.id === category.parent_id) ?? category;
  const children = all.filter((c) => c.parent_id === parent.id);
  const chip = (on: boolean) => `shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${on ? "border-navy bg-navy text-white" : "border-line bg-white"}`;
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{name}</PageTitle>
      <Link href={`/${lang}/notifications?c=${category.id}`} className="btn mb-3 !min-h-9 text-sm">🔔 {lang === "hi" ? "Follow करें" : "Follow"}</Link>
      {children.length > 0 && (
        <nav className="scrollbar-none -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
          {[parent, ...children].map((c, i) => <Link key={c.id} href={`/${lang}/category/${c.slug}`} className={chip(c.id === category.id)}>{i === 0 ? text[lang].all : lang === "hi" ? c.name_hi : c.name_en}</Link>)}
        </nav>
      )}
      <Stories items={await getArticles(lang, { categoryIds: ids })} lang={lang} />
    </div>
  );
}
