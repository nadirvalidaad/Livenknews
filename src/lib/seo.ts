import type { Metadata } from "next";
import { getIndex } from "./data";
import type { Lang } from "./i18n";

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "";

export const descriptions: Record<Lang, string> = {
  hi: "LIVE NK NEWS: भारत, उत्तर प्रदेश, स्थानीय और दुनिया की ताज़ा खबरें हिन्दी में।",
  en: "LIVE NK NEWS: latest news from India, Uttar Pradesh, local districts and the world.",
};

/** canonical + hreflang; `paths` में वही भाषा दें जिसका page सच में मौजूद है। */
export function alternates(lang: Lang, paths: Partial<Record<Lang, string>>): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const [l, path] of Object.entries(paths)) languages[l] = `/${l}${path}`;
  const fallback = languages.hi ?? languages.en;
  return { canonical: `/${lang}${paths[lang] ?? ""}`, languages: { ...languages, "x-default": fallback } };
}

export const both = (path: string) => ({ hi: path, en: path });

/** किन भाषाओं में इन categories की खबर है। null: पता नहीं (तब page को noindex न करें)। */
export async function langsWithStories(categoryIds: string[]) {
  const rows = await getIndex();
  return rows && (["hi", "en"] as const).filter((l) => rows.some((r) => r.language_code === l && categoryIds.includes(r.category_id)));
}
