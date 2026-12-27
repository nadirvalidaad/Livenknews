import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Stories } from "@/components/Stories";
import { getArticles, getCategories } from "@/lib/data";
import { toLang } from "@/lib/i18n";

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
  return { title: name, alternates: { canonical: `/${lang}/category/${category.slug}` } };
}

export default async function CategoryPage({ params }: Props) {
  const { lang, all, category, name } = await load(params);
  const ids = [category.id, ...all.filter((c) => c.parent_id === category.id).map((c) => c.id)];
  return (
    <>
      <h1 className="mb-4 text-3xl">{name}</h1>
      <Stories items={await getArticles(lang, { categoryIds: ids })} lang={lang} />
    </>
  );
}
