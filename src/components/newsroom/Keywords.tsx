"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";

// Built only from our own published stories and Google's real query data.
type Keyword = { id: number; keyword: string; language_code: "hi" | "en" };
type Story = { id: string; headline: string; content_text: string | null; seo_keywords: string[] | null; language_code: string; category_id: string; published_at: string };
type Name = { id: string; name_hi: string };

const clean = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const text = (s: Story) => clean([s.headline, ...(s.seo_keywords ?? []), s.content_text ?? ""].join(" "));
const daysAgo = (date: string) => Math.floor((Date.now() - Date.parse(date)) / 86400000);

export function Keywords({ queries, onOpen }: { queries: { key: string; impressions: number }[]; onOpen: (id: string) => void }) {
  const [list, setList] = useState<Keyword[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [categories, setCategories] = useState<Name[]>([]);
  const [word, setWord] = useState("");
  const [language, setLanguage] = useState<"hi" | "en">("hi");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const db = supabase();
    const [k, s, c] = await Promise.all([
      db.from("seo_keywords").select("id,keyword,language_code").order("id", { ascending: false }),
      db.from("articles").select("id,headline,content_text,seo_keywords,language_code,category_id,published_at").eq("status", "published").is("deleted_at", null).order("published_at", { ascending: false }).limit(500),
      db.from("categories").select("id,name_hi"),
    ]);
    const failed = k.error ?? s.error ?? c.error;
    if (failed) return setError(failed.message);
    setList(k.data as Keyword[]);
    setStories(s.data as Story[]);
    setCategories(c.data as Name[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function add() {
    const keyword = word.trim().replace(/\s+/g, " ");
    if (keyword.length < 2) return;
    const { error } = await supabase().from("seo_keywords").insert({ keyword, language_code: language });
    setError(error ? (error.code === "23505" ? "यह keyword पहले से है" : error.message) : "");
    if (!error) setWord("");
    await load();
  }
  async function remove(id: number) {
    const { error } = await supabase().from("seo_keywords").delete().eq("id", id);
    setError(error?.message ?? "");
    await load();
  }

  const all = stories.map((s) => ({ ...s, all: text(s) }));
  const gaps = queries.filter((q) => !all.some((s) => s.all.includes(clean(q.key)))).sort((a, b) => b.impressions - a.impressions).slice(0, 8);
  const quiet = categories.map((c) => ({ ...c, last: stories.find((s) => s.category_id === c.id)?.published_at })).filter((c) => !c.last || daysAgo(c.last) >= 7);
  const old = stories.filter((s) => daysAgo(s.published_at) >= 30).slice(-5);

  return (
    <section className="rounded border border-line bg-white p-4">
      <h2 className="text-lg">Keyword और content</h2>
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <input className="field min-w-0 flex-1" maxLength={80} value={word} onChange={(e) => setWord(e.target.value)} placeholder="Target keyword" aria-label="Target keyword" />
        <select className="field" value={language} onChange={(e) => setLanguage(e.target.value as "hi" | "en")} aria-label="Language"><option value="hi">हिन्दी</option><option value="en">EN</option></select>
        <button type="submit" className="btn !px-3">जोड़ें</button>
      </form>
      <ul className="divide-y divide-line text-sm">
        {list.map((k) => {
          const found = all.filter((s) => s.language_code === k.language_code && s.all.includes(clean(k.keyword)));
          return (
            <li key={k.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="font-semibold">{k.keyword}</p>
                {found.length
                  ? <button type="button" className="text-left text-xs text-muted underline" onClick={() => onOpen(found[0].id)}>{found.length} खबर · आख़िरी {daysAgo(found[0].published_at)} दिन पहले</button>
                  : <p className="text-xs text-accent">इस पर अभी कोई खबर नहीं</p>}
              </div>
              <button type="button" className="btn !min-h-9 !px-3" aria-label={`${k.keyword} हटाएँ`} onClick={() => void remove(k.id)}>✕</button>
            </li>
          );
        })}
      </ul>
      {gaps.length > 0 && <div className="mt-4 text-sm"><h3 className="font-bold">लोगों ने खोजा, पर हमारी खबर में नहीं</h3><p>{gaps.map((g) => g.key).join(" · ")}</p></div>}
      {quiet.length > 0 && <div className="mt-4 text-sm"><h3 className="font-bold">7 दिन से सूने विषय</h3><p className="text-muted">{quiet.map((c) => c.name_hi).join(" · ")}</p></div>}
      {old.length > 0 && (
        <div className="mt-4 text-sm">
          <h3 className="font-bold">पुरानी खबरें (30+ दिन), update पर विचार करें</h3>
          <ul>{old.map((s) => <li key={s.id}><button type="button" className="py-1 text-left underline" onClick={() => onOpen(s.id)}>{s.headline}</button></li>)}</ul>
        </div>
      )}
    </section>
  );
}
