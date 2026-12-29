// RSS feed: /rss (Hindi) and /rss?lang=en.
import { getArticles } from "@/lib/data";
import { toLang } from "@/lib/i18n";
import { xml, xmlResponse } from "@/lib/xml";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const lang = toLang(new URL(request.url).searchParams.get("lang") ?? "hi");
  const items = ((await getArticles(lang, { limit: 30 })) ?? []).map((a) => {
    const link = `${site}/${lang}/article/${encodeURIComponent(a.slug)}`;
    return `<item><title>${xml(a.headline)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(a.published_at).toUTCString()}</pubDate><description>${xml(a.summary ?? "")}</description></item>`;
  });
  return xmlResponse(`<rss version="2.0"><channel><title>LIVE NK NEWS</title><link>${site}/${lang}</link><description>LIVE NK NEWS</description><language>${lang}</language>${items.join("")}</channel></rss>`);
}
