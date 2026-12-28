import type { Metadata } from "next";
import { Reels } from "@/components/Reels";
import { Notice } from "@/components/Stories";
import { getArticles, getCategories } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

export const metadata: Metadata = { title: "Reels" };

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const [items, categories] = await Promise.all([getArticles(lang, { limit: 10 }), getCategories()]);
  if (!items) return <Notice alert>{text[lang].error}</Notice>;
  const first = items.map((a) => ({ ...a, content_json: null, content_text: a.content_text?.slice(0, 500) ?? null }));
  return <Reels key={lang} lang={lang} first={first} categories={categories} />;
}
