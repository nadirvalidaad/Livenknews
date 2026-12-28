import { getSlugByCode } from "@/lib/data";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const found = await getSlugByCode((await params).code);
  const path = found ? `/${found.language_code}/article/${encodeURIComponent(found.slug)}` : "/hi";
  // 307: an article address may still change, so browsers must not remember this.
  return Response.redirect(new URL(path, request.url), 307);
}
