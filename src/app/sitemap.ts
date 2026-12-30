import type { MetadataRoute } from "next";
import { getCategories, getIndex, getPlaces } from "@/lib/data";
import { langs } from "@/lib/i18n";
import { photoUrl } from "@/lib/media";
import { pages } from "@/lib/pages";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

// Latest 1000 stories; only pages that have something to show are listed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = siteUrl();
  const [categories, index] = await Promise.all([getCategories(), getIndex()]);
  const rows = index ?? [];
  const districts = await getPlaces([...new Set(rows.map((r) => r.location_id).filter(Boolean))]);
  const states = await getPlaces([...new Set(districts.map((p) => p.parent_id).filter((id): id is string => Boolean(id)))]);
  return langs.flatMap((lang) => {
    const mine = rows.filter((r) => r.language_code === lang);
    const used = new Set(mine.map((r) => r.category_id));
    const usedPlaces = new Set(mine.map((r) => r.location_id));
    const parents = new Set(districts.filter((p) => usedPlaces.has(p.id)).map((p) => p.parent_id));
    const places = [...new Map([...districts.filter((p) => usedPlaces.has(p.id)), ...states.filter((p) => parents.has(p.id))].map((p) => [p.id, p])).values()];
    return [
      { url: `${site}/${lang}` },
      ...["latest", "sections", "states", "team"].map((p) => ({ url: `${site}/${lang}/${p}` })),
      ...categories.filter((c) => used.has(c.id) || categories.some((s) => s.parent_id === c.id && used.has(s.id))).map((c) => ({ url: `${site}/${lang}/category/${c.slug}` })),
      ...places.map((p) => ({ url: `${site}/${lang}/location/${encodeURIComponent(lang === "hi" ? p.slug_hi : p.slug_en)}` })),
      ...[...new Set(mine.map((r) => r.author_id))].map((id) => ({ url: `${site}/${lang}/author/${id}` })),
      ...Object.keys(pages).map((p) => ({ url: `${site}/${lang}/${p}` })),
      ...mine.map((r) => ({ url: `${site}/${lang}/article/${encodeURIComponent(r.slug)}`, lastModified: r.updated_at, images: r.article_media.filter((m) => m.is_featured).map((m) => photoUrl(m.object_path)) })),
    ];
  });
}
