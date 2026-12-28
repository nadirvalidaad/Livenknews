"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";
import { Team } from "./Team";
import { Editor, type Draft, type Option } from "./Editor";

const fields = "id,headline,summary,content_text,content_json,language_code,category_id,location_id,slug,status,revision,is_breaking,is_featured,updated_at";

export function Desk({ userId }: { userId: string }) {
  const [articles, setArticles] = useState<Draft[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [places, setPlaces] = useState<Option[]>([]);
  // Only Super Admin can read `roles` today, so editorial controls are shown to Super Admin only.
  const [isAdmin, setIsAdmin] = useState(false);
  const [editing, setEditing] = useState<Draft | "new" | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"mine" | "all" | "team">("mine");

  const load = useCallback(async () => {
    const db = supabase();
    const [a, c, l, r] = await Promise.all([
      (tab === "all" ? db.from("articles").select(fields) : db.from("articles").select(fields).eq("author_id", userId))
        .is("deleted_at", null).order("updated_at", { ascending: false }).limit(100),
      db.from("categories").select("id,name_en,name_hi").eq("is_active", true).order("display_order"),
      db.from("locations").select("id,name_en,name_hi").eq("is_active", true).order("name_en").limit(1000),
      db.from("user_roles").select("roles(code)").eq("user_id", userId).maybeSingle(),
    ]);
    const failed = a.error ?? c.error ?? l.error ?? r.error;
    setError(failed?.message ?? "");
    setArticles((a.data ?? []) as Draft[]);
    setCategories(c.data ?? []);
    setPlaces(l.data ?? []);
    const role = r.data?.roles as unknown as { code: string } | null;
    setIsAdmin(role?.code === "super_admin");
  }, [userId, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between border-b-2 border-navy pb-3">
        <h1 className="text-2xl">Newsroom</h1>
        <button onClick={() => supabase().auth.signOut()} className="text-sm underline">Sign out</button>
      </header>
      {error && <p role="alert" className="mb-4 text-accent">{error}</p>}
      {isAdmin && !editing && (
        <nav className="mb-4 flex gap-2">
          {([["mine", "My articles"], ["all", "All articles"], ["team", "Team"]] as const).map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key} className={tab === key ? "btn-primary" : "btn"}>{label}</button>
          ))}
        </nav>
      )}
      {tab === "team" && !editing ? <Team userId={userId} /> : editing ? (
        <Editor
          userId={userId} isAdmin={isAdmin} categories={categories} places={places}
          article={editing === "new" ? null : editing}
          onClose={() => { setEditing(null); void load(); }}
        />
      ) : (
        <>
          <button onClick={() => setEditing("new")} className="btn-primary mb-4">New article</button>
          {!articles.length && <p className="text-muted">No articles yet.</p>}
          <ul className="divide-y divide-line">
            {articles.map((a) => (
              <li key={a.id}>
                <button onClick={() => setEditing(a)} className="block w-full py-3 text-left">
                  <span className="font-head text-lg font-bold">{a.headline}</span>
                  <span className="block text-sm text-muted">{a.language_code.toUpperCase()} · {a.status}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
