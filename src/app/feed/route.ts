import { getArticles } from "@/lib/data";
import { toLang } from "@/lib/i18n";

/** Next batch of published stories for "show more" and reels. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const offset = Math.min(Math.max(Math.trunc(Number(q.get("offset"))) || 0, 0), 100_000);
  const items = await getArticles(toLang(q.get("lang") ?? ""), { offset, limit: 20 });
  if (!items) return Response.json({ error: true }, { status: 503 });
  // The full story text stays behind; a short opening is enough for a card.
  return Response.json({ items: items.map((a) => ({ ...a, content_json: null, content_text: a.content_text?.slice(0, 500) ?? null })) });
}
