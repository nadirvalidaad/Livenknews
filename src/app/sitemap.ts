import type { MetadataRoute } from "next";
import { getArticles, getCategories } from "@/lib/data";
import { langs } from "@/lib/i18n";
import { pages } from "@/lib/pages";

export const dynamic = "force-dynamic";

// Latest 1000 stories per language; split into several sitemaps when the archive outgrows this.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const categories = await getCategories();
  const all = await Promise.all(langs.map(async (lang) => {
    const articles = (await getArticles(lang, { limit: 1000 })) ?? [];
    return [
      { url: `${site}/${lang}` },
      ...["latest", "sections", "states"].map((p) => ({ url: `${site}/${lang}/${p}` })),
      ...categories.map((c) => ({ url: `${site}/${lang}/category/${c.slug}` })),
      ...Object.keys(pages).map((p) => ({ url: `${site}/${lang}/${p}` })),
      ...articles.map((a) => ({ url: `${site}/${lang}/article/${encodeURIComponent(a.slug)}`, lastModified: a.updated_at })),
    ];
  }));
  return all.flat();
}
