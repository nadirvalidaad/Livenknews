"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/browser";
import { AiPanel } from "./AiPanel";
import { RichEditor } from "./RichEditor";
import { RichBody } from "@/components/RichBody";
import type { JSONContent } from "@tiptap/react";
import { RawStory } from "./RawStory";
import { SeoAssist } from "./SeoAssist";
import type { Composed } from "@/lib/draft";
import { releasePhotos, setArticlePhoto } from "@/lib/upload";
import { featured, type Media } from "@/lib/media";

export type Option = { id: string; name_en: string; name_hi: string };
export type Seed = { headline: string; notes: string; storyId?: string; language?: "hi" | "en"; categoryId?: string; locationId?: string;
  summary?: string; seoTitle?: string; seoDescription?: string; keywords?: string; sources?: { source: string; title: string; link: string }[]; missing?: string; ai?: boolean };
export type Draft = {
  seo_title?: string | null; seo_description?: string | null; seo_keywords?: string[] | null;
  story_id?: string;
  review_note?: string | null;
  id: string; headline: string; summary: string | null; content_text: string | null; content_json: JSONContent | null; language_code: "hi" | "en";
  category_id: string; location_id: string; slug: string; status: string; revision: number;
  is_breaking: boolean; is_featured: boolean; updated_at: string;
  published_at: string | null; author_id: string; article_media: Media[];
};

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "story";

// Older stories have only plain text; turn it into paragraphs for the editor.
const fromText = (text: string): JSONContent => ({
  type: "doc",
  content: text.split(/\n\s*\n/).filter((b) => b.trim()).map((b) =>
    b.startsWith("## ") ? { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: b.slice(3) }] }
      : { type: "paragraph", content: [{ type: "text", text: b.trim() }] }),
});

type Props = {
  userId: string; isAdmin: boolean; isSectionEditor?: boolean; article: Draft | null; seed?: Seed | null; onTranslate?: (a: Draft) => void;
  categories: Option[]; places: Option[]; onClose: () => void;
};

export function Editor({ userId, isAdmin, isSectionEditor, article, seed, onTranslate, categories, places, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  // Controlled values, so nothing typed is lost when a save fails.
  const [v, setV] = useState({
    language_code: article?.language_code ?? seed?.language ?? "hi",
    seo_title: article?.seo_title ?? seed?.seoTitle ?? "",
    seo_description: article?.seo_description ?? seed?.seoDescription ?? "",
    seo_keywords: article?.seo_keywords?.join(", ") ?? seed?.keywords ?? "",
    headline: article?.headline ?? seed?.headline.slice(0, 200) ?? "",
    summary: article?.summary ?? seed?.summary ?? "",
    content_text: article?.content_text ?? seed?.notes ?? "",
    category_id: article?.category_id ?? seed?.categoryId ?? "",
    location_id: article?.location_id ?? seed?.locationId ?? "",
    is_breaking: article?.is_breaking ?? false,
    is_featured: article?.is_featured ?? false,
    caption: featured(article?.article_media)?.caption ?? "",
    credit: featured(article?.article_media)?.credit_line ?? "",
  });
  const [body, setBody] = useState<JSONContent>(() => article?.content_json ?? fromText(article?.content_text ?? seed?.notes ?? ""));
  const [uploading, setUploading] = useState(false);
  // The rich editor reads `body` only when mounted, so replacing the body remounts it.
  const [editorKey, setEditorKey] = useState(0);
  const [previous, setPrevious] = useState<{ body: JSONContent; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);
  // content_text follows the editor, so it does not count as an edit on its own.
  const set = (key: keyof typeof v, value: string | boolean) => {
    if (key !== "content_text") setDirty(true);
    setV((old) => ({ ...old, [key]: value }));
  };
  const [aiMade, setAiMade] = useState(false);
  function fill(c: Composed, raw: string) {
    setPrevious({ body, text: v.content_text });
    const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const place = places.find((p) => same(p.name_en, c.location) || same(p.name_hi, c.location))
      ?? places.find((p) => raw.includes(p.name_hi) || raw.toLowerCase().includes(p.name_en.toLowerCase()));
    const next = fromText(c.body);
    setBody({ ...next, content: [...(next.content ?? []), ...(body.content ?? []).filter((n) => n.type === "image")] });
    setV((old) => ({
      ...old, headline: c.headline.slice(0, 200), summary: c.summary, content_text: c.body,
      seo_title: c.seoTitle, seo_description: c.seoDescription, seo_keywords: c.keywords,
      category_id: old.category_id || (categories.find((x) => same(x.name_en, c.category))?.id ?? ""),
      location_id: old.location_id || (place?.id ?? ""),
    }));
    setAiMade(true);
    setDirty(true);
    setEditorKey((k) => k + 1);
  }
  const [history, setHistory] = useState<{ revision: number; headline: string; status_snapshot: string; created_at: string }[]>([]);
  useEffect(() => {
    if (!article) return;
    void supabase().from("article_versions").select("revision,headline,status_snapshot,created_at").eq("article_id", article.id)
      .order("revision", { ascending: false }).limit(20).then(({ data }) => setHistory(data ?? []));
  }, [article]);
  const lockedPlace = Boolean(article) && !isAdmin;
  // Editors publish; reporters send for review. The database enforces the same rule.
  const canPublish = isAdmin || (isSectionEditor && Boolean(article) && article?.author_id !== userId);

  async function save(status: string, reviewNote?: string) {
    const missing = [!v.headline.trim() && "Title (शीर्षक)", !v.category_id && "Category", !v.location_id && "Location"].filter(Boolean);
    if (missing.length) return setError(`खबर save नहीं हुई। पहले भरें: ${missing.join(", ")} (Category और Location नीचे "Post settings" में हैं)`);
    if ((status === "published" || status === "submitted") && !v.content_text.trim() && !JSON.stringify(body).includes('"type":"image"')) return setError("Write the story before publishing.");
    if (status === "published") {
      if ((seed?.ai || aiMade) && !confirm("यह AI से बनी खबर है। क्या आपने तथ्य स्रोत से मिलाकर जाँच लिए हैं?")) return;
      if (v.content_text.includes("जाँच के नोट्स")) return setError("पहले जाँच के नोट्स हटाएँ, फिर publish करें।");
      // Catches a story written in one language but filed under the other edition.
      const letters = `${v.headline} ${v.content_text}`;
      const hindi = letters.match(/[\u0900-\u097F]/g)?.length ?? 0;
      const latin = letters.match(/[A-Za-z]/g)?.length ?? 0;
      if (v.language_code === "hi" && latin > hindi * 2 && !confirm("यह खबर English में लगती है, पर Language हिन्दी चुनी है। फिर भी publish करें?")) return;
      if (v.language_code === "en" && hindi > latin && !confirm("This story looks Hindi, but the language is English. Publish anyway?")) return;
    }
    setBusy(true);
    setError("");
    const db = supabase();
    const seo = { seo_title: v.seo_title.trim() || null, seo_description: v.seo_description.trim() || null, seo_keywords: v.seo_keywords.split(",").map((k) => k.trim()).filter(Boolean).slice(0, 10) };
    const content = { ...seo, headline: v.headline.trim(), summary: v.summary.trim() || null, content_text: v.content_text, content_json: body };
    const editorial = isAdmin ? { is_breaking: v.is_breaking, is_featured: v.is_featured } : {};
    try {
      let id = article?.id;
      let revision = article?.revision;
      if (!id) {
        // A second language edition joins the existing story.
        let storyId = seed?.storyId;
        if (!storyId) {
          const story = await db.from("stories").insert({ created_by: userId }).select("id").single();
          if (story.error) throw story.error;
          storyId = story.data.id as string;
        }
        id = crypto.randomUUID();
        // No .select() here: the read policy cannot see a row inside its own insert.
        const { error } = await db.from("articles").insert({
          id, story_id: storyId, author_id: userId, created_by: userId, status: "draft",
          language_code: v.language_code, category_id: v.category_id, location_id: v.location_id,
          slug: `${slugify(v.headline)}-${id.slice(0, 8)}`, ...content,
        });
        if (error) throw error;
        revision = 1;
      }
      // Photo goes first, so a story is never published without the picture chosen for it.
      const note = { caption: v.caption.trim() || null, credit_line: v.credit.trim() || null };
      const current = featured(article?.article_media);
      let main = current?.object_path;
      if (photo) main = await setArticlePhoto(id, userId, photo, note.caption ?? content.headline, note);
      else if (current && (note.caption !== (current.caption ?? null) || note.credit_line !== (current.credit_line ?? null))) {
        const changed = await db.from("article_media").update(note).eq("article_id", id).eq("object_path", current.object_path);
        if (changed.error) throw changed.error;
      }
      if (status === "published") {
        const inBody = [...JSON.stringify(body).matchAll(/article-media-public\/([^"?]+)/g)].map((m) => m[1]);
        await releasePhotos(main ? [main, ...inBody] : inBody);
      }
      // Matching on revision stops this save from overwriting someone else's newer edit.
      const { data, error } = await db.from("articles")
        .update({ ...content, ...editorial, ...(reviewNote === undefined ? {} : { review_note: reviewNote }), status, category_id: v.category_id, location_id: v.location_id })
        .eq("id", id).eq("revision", revision!).select("id");
      if (error) throw error;
      if (!data.length) throw new Error("This article was changed by someone else. Go back and open it again.");
      onClose();
    } catch (e) {
      const message = (e as { message?: string }).message ?? "Could not save.";
      // A new article may already be saved as a draft; leaving avoids creating it twice.
      if (!article) {
        alert(`${message}\nCheck your article list before trying again.`);
        onClose();
      } else setError(message);
    } finally {
      setBusy(false);
    }
  }

  const published = article?.status === "published";
  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-3">
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap gap-2 whitespace-nowrap border-b border-line bg-paper px-4 py-2">
        <button type="button" disabled={busy || uploading} aria-label="Back" className="btn !px-3" onClick={() => (!dirty || confirm("Leave without saving your changes?")) && onClose()}>←</button>
        <button type="button" className="btn ml-auto !px-3" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button>
        {canPublish ? <>
          {published
            ? <button type="button" disabled={busy || uploading} className="btn !px-3" onClick={() => confirm("Remove this story from the website?") && save("unpublished")}>Unpublish</button>
            : article?.status === "submitted"
              ? <button type="button" disabled={busy || uploading} className="btn !px-3" onClick={() => { const why = prompt("Reporter को क्या सुधारना है?")?.trim(); if (why) void save("draft", why); }}>वापस भेजें</button>
              : <button type="button" disabled={busy || uploading} className="btn !px-3" onClick={() => save("draft")}>Save draft</button>}
          <button type="button" disabled={busy || uploading} className="btn-primary !border-accent !bg-accent !px-3" onClick={() => save("published")}>{busy ? "Saving…" : published ? "Update" : "Publish"}</button>
        </> : !published && <>
          <button type="button" disabled={busy || uploading} className="btn !px-3" onClick={() => save("draft")}>Save draft</button>
          <button type="button" disabled={busy || uploading} className="btn-primary !border-accent !bg-accent !px-3" onClick={() => save("submitted")}>{busy ? "Saving…" : "Review के लिए भेजें"}</button>
        </>}
        {/* sticky bar के अंदर, ताकि नीचे scroll होने पर भी दिखे */}
        {error && <p role="alert" className="w-full whitespace-normal text-sm font-semibold text-accent">{error}</p>}
      </div>
      {seed?.sources && (
        <div className="rounded border border-line bg-white p-3 text-sm">
          <b>{seed.ai ? "AI draft: publish से पहले जाँचें" : "स्रोत"}</b>
          {seed.missing && <p className="font-semibold text-accent">जानकारी अधूरी है: {seed.missing}</p>}
          <ul className="mt-1 grid gap-1 text-xs">{seed.sources.map((x) => <li key={x.link}><a href={x.link} target="_blank" rel="noopener noreferrer" className="underline">{x.source}: {x.title}</a></li>)}</ul>
        </div>
      )}
      {article?.review_note && !published && <p className="border-l-4 border-accent bg-white p-3 text-sm"><b>Editor का नोट:</b> {article.review_note}</p>}
      {article?.status === "submitted" && !canPublish && <p className="text-sm text-muted">यह खबर review में है।</p>}
      {published && !canPublish && <p className="text-sm text-muted">Published खबर सिर्फ़ editor बदल सकता है।</p>}
      <input aria-label="Title" placeholder="Title / शीर्षक" value={v.headline} maxLength={200} onChange={(e) => set("headline", e.target.value)}
        className="w-full border-0 border-b-2 border-line bg-transparent py-2 font-head text-2xl font-bold focus:border-accent focus:outline-none" />
      {!published && <div className={preview ? "hidden" : ""}><RawStory language={v.language_code as "hi" | "en"} categories={categories.map((c) => c.name_en)} onFill={fill} /></div>}
      {preview && (
        <article className="border border-line bg-white p-4">
          <h2 className="text-3xl">{v.headline}</h2>
          {v.summary && <p className="my-3 text-muted">{v.summary}</p>}
          <RichBody doc={body} />
        </article>
      )}
      <div className={preview ? "hidden" : ""}>
        <RichEditor key={editorKey} language={v.language_code} initial={body} userId={userId} onUploading={setUploading}
          onChange={(json, text) => { setBody(json); setDirty(true); set("content_text", text); }} />
      </div>
      {!preview && <AiPanel language={v.language_code} headline={v.headline} text={v.content_text} onHeadline={(x) => set("headline", x)} onSummary={(x) => set("summary", x)}
        onCaption={(x) => {
          const caption = x.match(/^\W*Caption\W*?:\s*(.+)$/im)?.[1].replace(/\*+/g, "").trim();
          if (caption) set("caption", caption.slice(0, 200));
        }}
        onSeo={(x) => {
          const line = (name: string) => x.match(new RegExp(`^\\W*${name}\\W*?:\\s*(.+)$`, "im"))?.[1].replace(/\*+/g, "").trim();
          const title = line("Title"), description = line("Description"), keywords = line("Keywords");
          if (title) set("seo_title", title.slice(0, 70));
          if (description) set("seo_description", description.slice(0, 170));
          if (keywords) set("seo_keywords", keywords.slice(0, 200));
        }}
        onBody={(x) => {
          setPrevious({ body, text: v.content_text });
          // Photos already placed in the story are kept at the end.
          const next = fromText(x);
          setBody({ ...next, content: [...(next.content ?? []), ...(body.content ?? []).filter((n) => n.type === "image")] });
          set("content_text", x); setDirty(true); setEditorKey((k) => k + 1);
        }}
        onUndo={previous ? () => { setBody(previous.body); set("content_text", previous.text); setPrevious(null); setEditorKey((k) => k + 1); } : undefined} />}
      {article && onTranslate && (
        <button type="button" className="btn" disabled={busy || uploading} onClick={() => (!dirty || confirm("बिना save किए आगे बढ़ें?")) && onTranslate(article)}>
          🌐 {article.language_code === "hi" ? "English" : "हिन्दी"} version
        </button>
      )}
      <h2 className="mt-4 border-b border-line pb-1 text-lg">Post settings</h2>
      <label className="grid gap-1 text-sm">Language
        <select className="field" value={v.language_code} disabled={Boolean(article)} onChange={(e) => set("language_code", e.target.value)}>
          <option value="hi">हिन्दी</option>
          <option value="en">English</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm">Subheadline<textarea className="field" rows={2} value={v.summary} onChange={(e) => set("summary", e.target.value)} /></label>
      <label className="grid gap-1 text-sm">{article ? "Replace main photo (optional)" : "Main photo (optional)"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="field" onChange={(e) => { setPhoto(e.target.files?.[0] ?? null); setDirty(true); }} />
      </label>
      {(photo || featured(article?.article_media)) && (
        <>
          <label className="grid gap-1 text-sm">Photo caption<input className="field" maxLength={200} value={v.caption} onChange={(e) => set("caption", e.target.value)} placeholder="फ़ोटो में क्या है" /></label>
          <label className="grid gap-1 text-sm">Photo credit<input className="field" maxLength={100} value={v.credit} onChange={(e) => set("credit", e.target.value)} placeholder="फ़ोटो किसने ली / स्रोत" /></label>
        </>
      )}
      {([["category_id", "Category", categories], ["location_id", "Location", places]] as const).map(([key, label, options]) => (
        <label key={key} className="grid gap-1 text-sm">{label}
          <select className="field" value={v[key]} disabled={lockedPlace} onChange={(e) => set(key, e.target.value)}>
            <option value="">Select…</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.name_en} / {o.name_hi}</option>)}
          </select>
        </label>
      ))}
      <SeoAssist headline={v.headline} summary={v.summary} text={v.content_text} seoTitle={v.seo_title} seoDescription={v.seo_description}
        keywords={v.seo_keywords} hasPhoto={Boolean(photo || featured(article?.article_media))} caption={v.caption} />
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold">SEO (Google में कैसा दिखे)</summary>
        <div className="mt-2 grid gap-2">
          <label className="grid gap-1">SEO title<input className="field" maxLength={70} value={v.seo_title} onChange={(e) => set("seo_title", e.target.value)} placeholder="खाली हो तो headline" /></label>
          <label className="grid gap-1">SEO description<textarea className="field" rows={2} maxLength={170} value={v.seo_description} onChange={(e) => set("seo_description", e.target.value)} placeholder="खाली हो तो subheadline" /></label>
          <label className="grid gap-1">Keywords (comma से अलग)<input className="field" maxLength={200} value={v.seo_keywords} onChange={(e) => set("seo_keywords", e.target.value)} /></label>
        </div>
      </details>
      {isAdmin && ([["is_breaking", "Breaking news"], ["is_featured", "Featured"]] as const).map(([key, label]) => (
        <label key={key} className="flex gap-2 text-sm"><input type="checkbox" checked={v[key]} onChange={(e) => set(key, e.target.checked)} />{label}</label>
      ))}
      {history.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold">Earlier versions ({history.length})</summary>
          <ul className="divide-y divide-line">
            {history.map((h) => <li key={h.revision} className="py-2">#{h.revision} · {h.status_snapshot} · {new Date(h.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}<br />{h.headline}</li>)}
          </ul>
        </details>
      )}
    </form>
  );
}
