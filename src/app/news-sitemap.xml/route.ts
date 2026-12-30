// Google News sitemap: only stories from the last two days.
import { getIndex } from "@/lib/data";
import { xml, xmlResponse } from "@/lib/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const since = Date.now() - 48 * 3600 * 1000;
  const urls = ((await getIndex()) ?? []).filter((a) => Date.parse(a.published_at) >= since).map((a) =>
    `<url><loc>${site}/${a.language_code}/article/${encodeURIComponent(a.slug)}</loc><news:news><news:publication><news:name>LIVE NK NEWS</news:name><news:language>${a.language_code}</news:language></news:publication><news:publication_date>${xml(a.published_at)}</news:publication_date><news:title>${xml(a.headline)}</news:title></news:news></url>`);
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls.join("")}</urlset>`);
}
