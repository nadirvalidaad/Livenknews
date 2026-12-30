// Super Admin news radar. Sections read public RSS feeds live; the 24-hour summary reads
// the headlines collected every 30 minutes by the radar-collect function.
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

type Item = { title: string; link: string; source: string; at: number; traffic?: string; text?: string };

const plain = (html: string) => clean(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")).replace(/\s+/g, " ").trim();

/** What an AI draft may work from: the publishers' short feed summaries, or a full government release. */
async function material(links: string[]) {
  const lists = await Promise.allSettled(Object.values(feeds).flat().map(([source, url]) => read(source, url, true)));
  const known = new Map(lists.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).map((i) => [i.link, i.text ?? ""]));
  return Promise.all(links.map(async (link) => {
    // Only PIB pages are opened in full: PIB allows reuse with acknowledgment. The host is fixed.
    const host = URL.canParse(link) ? new URL(link).hostname : "";
    if (host === "pib.gov.in" || host === "www.pib.gov.in") {
      try {
        const res = await fetch(link, { signal: AbortSignal.timeout(8000), redirect: "error", cache: "no-store" });
        const text = res.ok ? [...(await res.text()).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plain(m[1])).filter((p) => p.length > 30).join("\n").slice(0, 8000) : "";
        if (text.length > 200) return { link, text, official: true };
      } catch { /* The feed summary below is used instead. */ }
    }
    return { link, text: known.get(link) ?? "", official: false };
  }));
}

async function read(source: string, url: string, withText = false): Promise<Item[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "LiveNKNews-Radar/1.0" }, cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const items = (await res.text()).split(/<item[\s>]/).slice(1, 26).map((x) => ({
    title: tag(x, "title"),
    link: tag(x, "ht:news_item_url") || tag(x, "link"),
    source, at: Date.parse(tag(x, "pubDate")) || 0,
    traffic: tag(x, "ht:approx_traffic") || undefined,
    text: withText ? plain(tag(x, "description")).slice(0, 600) : undefined,
  })).filter((i) => i.title && /^https?:\/\//.test(i.link));
  if (!items.length) throw new Error("No items");
  return items;
}

const stop = new Set("the a an and or of to in on for with from at by as is are was be has have after over says said new his her its their not will amid में के की का से को पर और है ने".split(" "));
const words = (s: string) => new Set((s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 && !stop.has(w)));

// Keyword rules, not AI: they can miss or mislabel a story, and the screen says so.
const topics: [string, RegExp][] = [
  ["Health & Safety", /outbreak|virus|disease|hospital|health|flood|quake|cyclone|fire|blast|accident|killed|dead|alert|बीमारी|वायरस|बाढ़|भूकंप|हादसा|मौत/i],
  ["Politics", /minister|parliament|election|govern|court|policy|party|modi|सरकार|मंत्री|चुनाव|संसद|अदालत/i],
  ["Economy", /econom|market|rupee|bank|inflation|tax|trade|budget|gdp|बाज़ार|अर्थ|बैंक|बजट|महंगाई/i],
  ["Tech & Education", /tech|\bai\b|isro|space|science|exam|school|universit|student|परीक्षा|स्कूल|छात्र|विज्ञान/i],
];

/** 0-100 from three visible facts: independent outlets, age, and a public-safety keyword. */
function priority(sources: number, at: number, safety: boolean) {
  const hours = at ? (Date.now() - at) / 3600000 : 48;
  return Math.round(Math.min(sources, 4) * 15 + (hours < 3 ? 20 : hours < 12 ? 10 : 0) + (safety ? 20 : 0));
}

/** Compares headlines of the last 6 hours with older ones; one headline is too little to say. */
function trend(items: Item[]) {
  if (items.length < 2) return undefined;
  const recent = items.filter((i) => Date.now() - i.at < 6 * 3600000).length;
  return recent > items.length - recent ? "Rising" : recent === 0 ? "Falling" : "Stable";
}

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
  return groups.map((g) => {
    const sources = new Set(g.items.map((i) => i.source)).size;
    const titles = g.items.map((i) => i.title).join(" ");
    const topic = topics.find(([, rule]) => rule.test(titles))?.[0] ?? "Other";
    return { items: g.items, sources, topic, priority: priority(sources, g.items[0].at, topic === "Health & Safety") };
  }).sort((a, b) => b.priority - a.priority || b.items[0].at - a.items[0].at).slice(0, 30);
}

const headlines = (authorization: string, since: string) =>
  fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/radar_items?select=section,title,link,source,published_at,seen_at&seen_at=gte.${since}&order=seen_at.desc&limit=1000`,
    { headers: { Authorization: authorization, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! }, cache: "no-store" });

/** The last 24 hours of collected headlines, arranged by module. */
async function dashboard(authorization: string) {
  const [res, trends] = await Promise.all([
    headlines(authorization, new Date(Date.now() - 86400000).toISOString()),
    read("Google Trends", feeds.trends[0][1]).catch(() => [] as Item[]),
  ]);
  if (!res.ok) return Response.json({ error: "Dashboard अभी नहीं मिला।" }, { status: 502 });
  const rows = (await res.json()) as { section: string; title: string; link: string; source: string; published_at: string | null; seen_at: string }[];
  const grouped = (section: string) => cluster(rows.filter((r) => r.section === section)
    .map((r) => ({ title: r.title, link: r.link, source: r.source, at: Date.parse(r.published_at ?? r.seen_at) })))
    .map((s) => ({
      ...s, trend: trend(s.items),
      trending: trends.find((t) => t.title.length > 3 && s.items.some((i) => ` ${i.title.toLowerCase()} `.includes(` ${t.title.toLowerCase()} `)))?.title,
    }));
  const modules = { india: grouped("india"), up: grouped("up"), world: grouped("world"), sports: grouped("sports") };
  const news = [...modules.india, ...modules.up, ...modules.world];
  // Alerts follow editorial facts, not popularity.
  const alerts = news.flatMap((s) => {
    const reason = s.topic === "Health & Safety" && s.priority >= 35 ? "सेहत / सुरक्षा"
      : s.sources >= 3 ? "बड़ी खबर" : s.trend === "Rising" ? "बढ़ती हुई खबर"
      : s.trending && s.sources === 1 ? "Trending पर पुष्टि बाकी" : "";
    return reason ? [{ ...s, reason }] : [];
  }).sort((a, b) => b.priority - a.priority).slice(0, 5);
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.source, (counts.get(r.source) ?? 0) + 1);
  return Response.json({
    checkedAt: rows.length ? Date.parse(rows[0].seen_at) : 0,
    total: rows.length, confirmed: news.filter((s) => s.sources > 1).length,
    coverage: [...counts].sort((a, b) => b[1] - a[1]),
    alerts, trends: trends.slice(0, 10),
    modules: Object.fromEntries(Object.entries(modules).map(([k, v]) => [k, v.slice(0, 3)])),
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const authorization = request.headers.get("Authorization");
  if (!authorization || !(await isSuperAdmin(authorization))) return Response.json({ error: "Super Admin only" }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const section = params.get("s") ?? "india";
  if (section === "material") return Response.json({ items: await material(params.getAll("u").slice(0, 6)) }, { headers: { "Cache-Control": "no-store" } });
  if (section === "dashboard") return dashboard(authorization);
  const list = feeds[Object.hasOwn(feeds, section) ? (section as keyof typeof feeds) : "india"];
  const [results, searched] = await Promise.all([
    Promise.allSettled(list.map(([source, url]) => read(source, url))),
    section === "trends" ? Promise.resolve([] as Item[]) : read("Google Trends", feeds.trends[0][1]).catch(() => [] as Item[]),
  ]);
  return Response.json({
    checkedAt: Date.now(),
    failed: list.filter((_, i) => results[i].status === "rejected").map(([source]) => source),
    stories: cluster(results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))).map((s) => ({
      ...s,
      // A search term appearing in a headline shows interest, not truth.
      trending: searched.find((t) => t.title.length > 3 && s.items.some((i) => ` ${i.title.toLowerCase()} `.includes(` ${t.title.toLowerCase()} `)))?.title,
    })),
  }, { headers: { "Cache-Control": "no-store" } });
}
