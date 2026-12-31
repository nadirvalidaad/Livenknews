"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/browser";
import { Install } from "@/components/Install";
import { Mark } from "@/components/Logo";
import { IdCard } from "./IdCard";
import { Team } from "./Team";
import { Ads } from "./Ads";
import { Radar } from "./Radar";
import { ArticleList } from "./ArticleList";
import { showDraftPhoto } from "@/lib/upload";
import { Editor, type Seed, type Draft, type Option } from "./Editor";

const Cards = dynamic(() => import("./Cards").then((m) => m.Cards), { ssr: false, loading: () => <p className="text-muted">खुल रहा है…</p> });
const Seo = dynamic(() => import("./Seo").then((m) => m.Seo), { ssr: false, loading: () => <p className="text-muted">खुल रहा है…</p> });

const Notify = dynamic(() => import("./Notify").then((m) => m.Notify), { ssr: false, loading: () => <p className="text-muted">खुल रहा है…</p> });

const fields = "id,seo_title,seo_description,seo_keywords,story_id,headline,summary,content_text,content_json,language_code,category_id,location_id,slug,status,revision,is_breaking,is_featured,updated_at,published_at,author_id,review_note,article_media(object_path,alt_text,is_featured,caption,credit_line)";

export function Desk({ userId }: { userId: string }) {
  // draft photos private हैं; जो image public पर न खुले उसे signed link से दिखाएँ
  useEffect(() => {
    document.addEventListener("error", showDraftPhoto, true);
    return () => document.removeEventListener("error", showDraftPhoto, true);
  }, []);
  const [articles, setArticles] = useState<Draft[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [places, setPlaces] = useState<Option[]>([]);
  // The database enforces these rules; the flags only decide what is shown.
  const [role, setRole] = useState("");
  const [editing, setEditing] = useState<Draft | "new" | null>(null);
  const [error, setError] = useState("");
  const [card, setCard] = useState(false);
  const [authors, setAuthors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [seed, setSeed] = useState<Seed | null>(null);

  // Opens the other language edition of a story, creating a draft seeded with the original text.
  async function translate(a: Draft) {
    const language = a.language_code === "hi" ? "en" : "hi";
    const { data, error } = await supabase().from("articles").select(fields).eq("story_id", a.story_id!).eq("language_code", language).maybeSingle();
    if (error) return setError(error.message);
    if (data) return setEditing(data as unknown as Draft);
    setSeed({ headline: a.headline, notes: a.content_text ?? "", storyId: a.story_id, language, categoryId: a.category_id, locationId: a.location_id });
    setEditing("new");
  }
  async function openById(id: string) {
    const { data, error } = await supabase().from("articles").select(fields).eq("id", id).maybeSingle();
    if (error || !data) return setError(error?.message ?? "खबर नहीं खुली");
    setEditing(data as unknown as Draft);
  }

  const [tab, setTab] = useState<"mine" | "all" | "review" | "radar" | "seo" | "push" | "cards" | "team" | "ads">("mine");

  const isEditor = role === "super_admin" || role === "admin" || role === "chief_editor";
  const isSectionEditor = role === "section_editor";

  const load = useCallback(async () => {
    const db = supabase();
    setLoading(true);
    const [a, c, l, r] = await Promise.all([
      (tab === "all" ? db.from("articles").select(fields)
        : tab === "review" ? db.from("articles").select(fields).eq("status", "submitted")
        : db.from("articles").select(fields).eq("author_id", userId))
        .is("deleted_at", null).order("updated_at", { ascending: false }).limit(100),
      db.from("categories").select("id,name_en,name_hi").eq("is_active", true).order("display_order"),
      db.from("locations").select("id,name_en,name_hi").eq("is_active", true).order("name_en").limit(1000),
      db.from("user_roles").select("roles(code)").eq("user_id", userId).maybeSingle(),
    ]);
    const failed = a.error ?? c.error ?? l.error ?? r.error;
    setError(failed?.message ?? "");
    const list = (a.data ?? []) as unknown as Draft[];
    setArticles(list);
    setLoading(false);
    if (tab !== "mine" && list.length) {
      const { data } = await db.from("profiles").select("id,display_name,full_name").in("id", [...new Set(list.map((x) => x.author_id))]);
      setAuthors(Object.fromEntries((data ?? []).map((p) => [p.id, p.display_name ?? p.full_name])));
    }
    setCategories(c.data ?? []);
    setPlaces(l.data ?? []);
    setRole((r.data?.roles as unknown as { code: string } | null)?.code ?? "");
  }, [userId, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-navy pb-3">
        <h1 className="flex items-center gap-2 text-xl"><Mark className="h-8" />Newsroom</h1>
        <div className="flex items-center gap-2">
          <Install lang="hi" title="NK Desk ऐप लगाएँ" />
          <a href="/hi" target="_blank" rel="noopener" className="btn whitespace-nowrap !px-3 text-sm">View site</a>
          <button type="button" onClick={() => confirm("Sign out?") && supabase().auth.signOut()} className="btn whitespace-nowrap !px-3 text-sm">Sign out</button>
        </div>
      </header>
      {error && <p role="alert" className="mb-4 text-accent">{error}</p>}
      {card ? <IdCard userId={userId} onClose={() => setCard(false)} /> : <>
      {!editing && role && <button type="button" onClick={() => setCard(true)} className="btn mb-3 w-full">🪪 मेरा ID कार्ड</button>}
      {(isEditor || isSectionEditor) && !editing && (
        <nav className="mb-4 flex gap-1 overflow-x-auto rounded border border-line bg-white p-1">
          {([["mine", "मेरी खबरें"], ["all", "सब खबरें"], ["review", "Review"], ["radar", "Radar"], ["seo", "SEO"], ["push", "🔔"], ["cards", "Card"], ["team", "Team"], ["ads", "Ads"]] as const).filter(([key]) => key === "mine" || key === "review" || (key === "all" || key === "push" || key === "cards" ? isEditor : key === "team" ? role === "super_admin" || role === "admin" : role === "super_admin")).map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key} className={`min-h-10 flex-auto shrink-0 whitespace-nowrap rounded-sm px-3 text-sm font-semibold ${tab === key ? "bg-navy text-white" : "text-muted"}`}>{label}</button>
          ))}
        </nav>
      )}
      {tab === "radar" && !editing ? <Radar onDraft={(next) => { setSeed(next); setEditing("new"); }} /> : tab === "seo" && !editing ? <Seo onOpen={openById} /> : tab === "push" && !editing ? <Notify userId={userId} isSuper={role === "super_admin"} categories={categories} places={places} /> : tab === "cards" && !editing ? <Cards /> : tab === "team" && !editing ? <Team userId={userId} isSuper={role === "super_admin"} /> : tab === "ads" && !editing ? <Ads userId={userId} /> : editing ? (
        <Editor
          key={editing === "new" ? "new" : editing.id} onTranslate={isSectionEditor ? undefined : translate}
          userId={userId} isAdmin={isEditor} isSectionEditor={isSectionEditor} categories={categories} places={places}
          article={editing === "new" ? null : editing} seed={editing === "new" ? seed : null}
          onClose={() => { setSeed(null); setEditing(null); void load(); }}
        />
      ) : (
        <ArticleList
          articles={articles} categories={categories} authors={authors} loading={loading}
          showAuthor={tab !== "mine"} onOpen={setEditing} onNew={() => setEditing("new")}
        />
      )}
      </>}
    </main>
  );
}
