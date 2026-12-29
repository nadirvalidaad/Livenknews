// Super Admin news radar. Reads public RSS feeds on request and stores nothing.
export const dynamic = "force-dynamic";

const bbc = "https://feeds.bbci.co.uk";
const feeds = {
  india: [["BBC", `${bbc}/news/world/asia/india/rss.xml`], ["BBC हिन्दी", `${bbc}/hindi/rss.xml`], ["The Hindu", "https://www.thehindu.com/news/national/feeder/default.rss"],
    ["Indian Express", "https://indianexpress.com/section/india/feed/"], ["NDTV", "https://feeds.feedburner.com/ndtvnews-india-news"], ["PIB", "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3"]],
  up: [["Indian Express", "https://indianexpress.com/section/cities/lucknow/feed/"], ["The Hindu", "https://www.thehindu.com/news/national/other-states/feeder/default.rss"]],
  world: [["BBC", `${bbc}/news/world/rss.xml`], ["The Hindu", "https://www.thehindu.com/news/international/feeder/default.rss"], ["Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"]],
  sports: [["BBC Cricket", `${bbc}/sport/cricket/rss.xml`], ["The Hindu", "https://www.thehindu.com/sport/feeder/default.rss"], ["Indian Express", "https://indianexpress.com/section/sports/feed/"]],
  trends: [["Google Trends", "https://trends.google.com/trending/rss?geo=IN"]],
} as const;

async function isSuperAdmin(authorization: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const headers = { Authorization: authorization, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! };
  const user = await fetch(`${base}/auth/v1/user`, { headers, cache: "no-store" });
  if (!user.ok) return false;
  const { id } = (await user.json()) as { id: string };
  const res = await fetch(`${base}/rest/v1/user_roles?select=roles(code)&user_id=eq.${id}`, { headers, cache: "no-store" });
  if (!res.ok) return false;
  const rows = (await res.json()) as { roles: { code: string } | null }[];
  return rows.some((r) => r.roles?.code === "super_admin");
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const clean = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&#(x?[0-9a-f]+);/gi, (m, n) => {
  const code = n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n);
  return code <= 0x10ffff ? String.fromCodePoint(code) : m;
}).replace(/&(amp|lt|gt|quot|apos);/g, (_, n) => entities[n]).trim();
const tag = (xml: string, name: string) => clean(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "");

type Item = { title: string; link: string; source: string; at: number; traffic?: string };

async function read(source: string, url: string): Promise<Item[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "LiveNKNews-Radar/1.0" }, cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const items = (await res.text()).split(/<item[\s>]/).slice(1, 26).map((x) => ({
    title: tag(x, "title"),
    link: tag(x, "ht:news_item_url") || tag(x, "link"),
    source, at: Date.parse(tag(x, "pubDate")) || 0,
    traffic: tag(x, "ht:approx_traffic") || undefined,
  })).filter((i) => i.title && /^https?:\/\//.test(i.link));
  if (!items.length) throw new Error("No items");
  return items;
}

const stop = new Set("the a an and or of to in on for with from at by as is are was be has have after over says said new his her its their not will amid में के की का से को पर और है ने".split(" "));
const words = (s: string) => new Set((s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 && !stop.has(w)));

/** Groups headlines that share most of their words. A guess, so every link stays visible. */
function cluster(items: Item[]) {
  const groups: { items: Item[]; words: Set<string> }[] = [];
  for (const item of items.sort((a, b) => b.at - a.at)) {
    const w = words(item.title);
    const match = groups.find((g) => {
      const shared = [...w].filter((x) => g.words.has(x)).length;
      return shared >= 3 && shared / Math.min(w.size, g.words.size) >= 0.5;
    });
    if (match) match.items.push(item);
    else groups.push({ items: [item], words: w });
  }
  return groups.map((g) => ({ items: g.items, sources: new Set(g.items.map((i) => i.source)).size }))
    .sort((a, b) => b.sources - a.sources || b.items[0].at - a.items[0].at).slice(0, 30);
}

export async function GET(request: Request) {
  const authorization = request.headers.get("Authorization");
  if (!authorization || !(await isSuperAdmin(authorization))) return Response.json({ error: "Super Admin only" }, { status: 403 });
  const section = new URL(request.url).searchParams.get("s") ?? "india";
  const list = feeds[Object.hasOwn(feeds, section) ? (section as keyof typeof feeds) : "india"];
  const results = await Promise.allSettled(list.map(([source, url]) => read(source, url)));
  return Response.json({
    checkedAt: Date.now(),
    failed: list.filter((_, i) => results[i].status === "rejected").map(([source]) => source),
    stories: cluster(results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))),
  }, { headers: { "Cache-Control": "no-store" } });
}
