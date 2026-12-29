// Saves new headlines from fixed public RSS feeds. Takes no input, so it is safe to call without
// a login; radar_state limits it to one run in 20 minutes.
import { createClient } from "npm:@supabase/supabase-js@2";

const feeds: [string, string, string][] = [
  ["india", "BBC", "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml"],
  ["india", "BBC हिन्दी", "https://feeds.bbci.co.uk/hindi/rss.xml"],
  ["india", "The Hindu", "https://www.thehindu.com/news/national/feeder/default.rss"],
  ["india", "Indian Express", "https://indianexpress.com/section/india/feed/"],
  ["india", "NDTV", "https://feeds.feedburner.com/ndtvnews-india-news"],
  ["india", "PIB", "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3"],
  ["up", "Indian Express", "https://indianexpress.com/section/cities/lucknow/feed/"],
  ["world", "BBC", "https://feeds.bbci.co.uk/news/world/rss.xml"],
  ["world", "Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"],
  ["sports", "BBC Cricket", "https://feeds.bbci.co.uk/sport/cricket/rss.xml"],
  ["sports", "The Hindu", "https://www.thehindu.com/sport/feeder/default.rss"],
];

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const clean = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&#(x?[0-9a-f]+);/gi, (m, n) => {
  const code = n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n);
  return code <= 0x10ffff ? String.fromCodePoint(code) : m;
}).replace(/&(amp|lt|gt|quot|apos);/g, (_, n) => entities[n]).trim();
const tag = (xml: string, name: string) => clean(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "");

async function read([section, source, url]: [string, string, string]) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "LiveNKNews-Radar/1.0" } });
  if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`);
  return (await res.text()).split(/<item[\s>]/).slice(1, 26).map((x) => {
    const at = Date.parse(tag(x, "pubDate"));
    return { section, source, title: tag(x, "title").slice(0, 300), link: tag(x, "link"), published_at: at ? new Date(at).toISOString() : null };
  }).filter((i) => i.title && /^https?:\/\//.test(i.link));
}

Deno.serve(async () => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const claim = await db.from("radar_state").update({ last_run: new Date().toISOString() }).eq("id", true)
    .lt("last_run", new Date(Date.now() - 20 * 60000).toISOString()).select("id");
  if (claim.error) return Response.json({ error: "State unavailable" }, { status: 500 });
  if (!claim.data.length) return Response.json({ skipped: true });
  const results = await Promise.allSettled(feeds.map(read));
  const items = [...new Map(results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).map((i) => [i.link, i])).values()];
  const saved = await db.from("radar_items").upsert(items, { onConflict: "link", ignoreDuplicates: true });
  if (saved.error) return Response.json({ error: "Could not save" }, { status: 500 });
  await db.from("radar_items").delete().lt("seen_at", new Date(Date.now() - 7 * 86400000).toISOString());
  return Response.json({ found: items.length, failed: results.filter((r) => r.status === "rejected").length });
});
