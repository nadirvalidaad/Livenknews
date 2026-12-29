// Google News sitemap: only stories from the last two days.
import { getArticles } from "@/lib/data";
import { langs } from "@/lib/i18n";
import { xml, xmlResponse } from "@/lib/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const since = Date.now() - 48 * 3600 * 1000;
  const lists = await Promise.all(langs.map(async (lang) => ((await getArticles(lang, { limit: 500 })) ?? []).map((a) => ({ a, lang }))));
  const urls = lists.flat().filter(({ a }) => Date.parse(a.published_at) >= since).map(({ a, lang }) =>
    `<url><loc>${site}/${lang}/article/${encodeURIComponent(a.slug)}</loc><news:news><news:publication><news:name>LIVE NK NEWS</news:name><news:language>${lang}</news:language></news:publication><news:publication_date>${xml(a.published_at)}</news:publication_date><news:title>${xml(a.headline)}</news:title></news:news></url>`);
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls.join("")}</urlset>`);
}
