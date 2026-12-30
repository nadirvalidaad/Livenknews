import { cache } from "react";
import { defaultSettings, type Ad, type AdSettings } from "./ads";
import { createClient } from "@supabase/supabase-js";
import type { Lang } from "./i18n";
import type { Doc } from "@/components/RichBody";
import type { Media } from "./media";

// Public, anonymous client: Row Level Security decides what is visible.
function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing");
  return createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 60 } }) },
  });
}

export type Article = {
  id: string; headline: string; slug: string; summary: string | null; content_text: string | null;
  seo_title: string | null; seo_description: string | null; seo_keywords?: string[] | null; published_at: string; updated_at: string;
  is_breaking: boolean; author_id: string; category_id: string; location_id: string; story_id: string; article_media: Media[]; content_json: Doc | null;
};
export type Category = { id: string; parent_id: string | null; slug: string; name_en: string; name_hi: string };
export type Place = { id: string; location_type: string; name_en: string; name_hi: string; slug_en: string; slug_hi: string };

const fields = "id,headline,slug,summary,content_text,content_json,seo_title,seo_description,seo_keywords,published_at,updated_at,is_breaking,author_id,category_id,location_id,story_id,article_media(object_path,alt_text,is_featured,caption,credit_line)";

type Filter = { categoryIds?: string[]; locationIds?: string[]; authorId?: string; search?: string; oldestFirst?: boolean; limit?: number; offset?: number };

/** Returns null when the database cannot be reached, so pages never show an outage as "no news". */
export async function getArticles(lang: Lang, f: Filter = {}): Promise<Article[] | null> {
  try {
    let q = db().from("articles").select(fields).eq("language_code", lang).eq("status", "published").is("deleted_at", null)
      .order("published_at", { ascending: f.oldestFirst ?? false }).order("id")
      .range(f.offset ?? 0, (f.offset ?? 0) + (f.limit ?? 30) - 1);
    if (f.categoryIds) q = q.in("category_id", f.categoryIds);
    if (f.locationIds) q = q.in("location_id", f.locationIds);
    if (f.authorId) q = q.eq("author_id", f.authorId);
    if (f.search) q = q.or(`headline.ilike.%${f.search}%,content_text.ilike.%${f.search}%`);
    const { data, error } = await q;
    if (error) throw error;
    return data as Article[];
  } catch (e) {
    console.error(e);
    return null;
  }
}

export async function getArticle(lang: Lang, slug: string) {
  const { data, error } = await db().from("articles").select(fields)
    .eq("language_code", lang).eq("slug", slug).eq("status", "published").is("deleted_at", null).maybeSingle();
  if (error) throw error;
  return data as Article | null;
}

export async function getAuthor(id: string) {
  const { data } = await db().from("profiles").select("display_name,full_name,designation,avatar_path").eq("id", id).maybeSingle();
  if (!data) return null;
  return { name: (data.display_name ?? data.full_name) as string, designation: data.designation as string | null, avatar: data.avatar_path as string | null };
}

export async function getTranslation(storyId: string, lang: Lang) {
  const { data } = await db().from("articles").select("slug").eq("story_id", storyId)
    .eq("language_code", lang === "hi" ? "en" : "hi").eq("status", "published").is("deleted_at", null).maybeSingle();
  return (data?.slug ?? null) as string | null;
}

export async function getCategories(): Promise<Category[]> {
  try {
    const { data, error } = await db().from("categories").select("id,parent_id,slug,name_en,name_hi").eq("is_active", true).order("display_order");
    if (error) throw error;
    return data;
  } catch (e) {
    console.error(e);
    return [];
  }
}

const placeFields = "id,location_type,name_en,name_hi,slug_en,slug_hi";

export async function getStates(): Promise<Place[]> {
  try {
    const { data, error } = await db().from("locations").select(placeFields).in("location_type", ["state", "union_territory"]).eq("is_active", true).order("name_en");
    if (error) throw error;
    return data;
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function getDistricts(stateId: string): Promise<Place[]> {
  try {
    const { data, error } = await db().from("locations").select(placeFields).eq("parent_id", stateId).eq("location_type", "district").eq("is_active", true).order("name_en");
    if (error) throw error;
    return data;
  } catch (e) {
    console.error(e);
    return [];
  }
}

/** null: no such member. undefined: the check itself failed. */
export async function verifyMember(id: string) {
  try {
    const { data, error } = await db().rpc("verify_member", { p_id: id });
    if (error) throw error;
    return ((data as { name: string; role_code: string | null; designation: string | null }[])[0]) ?? null;
  } catch (e) {
    console.error(e);
    return undefined;
  }
}

export async function getPlace(lang: Lang, slug: string) {
  const { data, error } = await db().from("locations").select(placeFields).eq(lang === "hi" ? "slug_hi" : "slug_en", slug).eq("is_active", true).limit(1).maybeSingle();
  if (error) throw error;
  return data as Place | null;
}

export async function getPlaceName(lang: Lang, id: string): Promise<string | undefined> {
  const { data } = await db().from("locations").select("name_en,name_hi").eq("id", id).maybeSingle();
  return data ? (lang === "hi" ? data.name_hi : data.name_en) : undefined;
}

export async function getSlugByCode(code: string) {
  if (!/^[0-9a-f]{8}$/.test(code)) return null;
  const { data, error } = await db().from("articles").select("slug, language_code")
    .gte("id", `${code}-0000-0000-0000-000000000000`).lte("id", `${code}-ffff-ffff-ffff-ffffffffffff`)
    .eq("status", "published").is("deleted_at", null).limit(1).maybeSingle();
  if (error) throw error;
  return data as { slug: string; language_code: string } | null;
}

/** Running ads only (row rules hide the rest). An ad problem must never take the news page down. */
export const getAds = cache(async (): Promise<{ settings: AdSettings; ads: Ad[] }> => {
  try {
    const [s, p] = await Promise.all([
      db().from("site_settings").select("setting_value").eq("setting_key", "ads").maybeSingle(),
      db().from("ad_placements").select("id,placement_code,device_target,language_code,category_id,advertisements!inner(name,ad_code,image_path,destination_url)")
        .eq("is_enabled", true).order("priority", { ascending: false }).order("created_at").limit(100),
    ]);
    if (s.error || p.error) throw s.error ?? p.error;
    const settings = { ...defaultSettings, ...(s.data?.setting_value as Partial<AdSettings> | undefined) };
    const rows = (p.data ?? []) as unknown as { id: string; placement_code: string; device_target: Ad["device"]; language_code: string | null; category_id: string | null; advertisements: { name: string; ad_code: string | null; image_path: string | null; destination_url: string | null } }[];
    const ads = rows.flatMap((r) => r.advertisements?.ad_code || r.advertisements?.image_path ? [{ id: r.id, slot: r.placement_code, code: r.advertisements.ad_code ?? "", name: r.advertisements.name, image: r.advertisements.image_path, link: r.advertisements.destination_url, device: r.device_target, language: r.language_code, categoryId: r.category_id }] : []);
    return { settings, ads: settings.enabled ? ads : [] };
  } catch (e) {
    console.error("ads", e);
    return { settings: defaultSettings, ads: [] };
  }
});

/** District id to its state id, only for the places asked about. */
export async function getParents(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const { data, error } = await db().from("locations").select("id,parent_id").in("id", ids);
  if (error) console.error(error);
  return new Map((data ?? []).flatMap((l) => (l.parent_id ? [[l.id as string, l.parent_id as string] as const] : [])));
}

/** Published stories by one writer, both editions together. */
export async function countByAuthor(id: string) {
  const { count } = await db().from("articles").select("id", { count: "exact", head: true }).eq("author_id", id).eq("status", "published").is("deleted_at", null);
  return count ?? 0;
}

export type IndexRow = { language_code: Lang; category_id: string; location_id: string; author_id: string; slug: string; headline: string; published_at: string; updated_at: string; article_media: { object_path: string; is_featured: boolean }[] };

/** Sitemaps के लिए हल्की सूची (body के बिना)। एक बार में अधिकतम 1000 नई खबरें। */
export const getIndex = cache(async (): Promise<IndexRow[] | null> => {
  const { data, error } = await db().from("articles").select("language_code,category_id,location_id,author_id,slug,headline,published_at,updated_at,article_media(object_path,is_featured)")
    .eq("status", "published").is("deleted_at", null).order("published_at", { ascending: false }).limit(1000);
  if (error) console.error(error);
  return error ? null : (data as IndexRow[]);
});

export async function getPlaces(ids: string[]): Promise<(Place & { parent_id: string | null })[]> {
  if (!ids.length) return [];
  const { data, error } = await db().from("locations").select(`${placeFields},parent_id`).in("id", ids).eq("is_active", true);
  if (error) console.error(error);
  return data ?? [];
}

export type Member = { id: string; name: string; role_code: string | null; designation: string | null; avatar_path: string | null };

export async function getTeam(): Promise<Member[] | null> {
  const { data, error } = await db().rpc("team_members");
  if (error) console.error(error);
  return error ? null : (data as Member[]);
}
