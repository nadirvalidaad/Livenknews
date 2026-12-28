"use client";
import { useCallback, useEffect, useState } from "react";
import { AdFrame } from "@/components/AdFrame";
import { defaultSettings, slots, type AdSettings, type Slot } from "@/lib/ads";
import { supabase } from "@/lib/browser";

type Row = { id: string; name: string; status: string; ad_code: string | null; ad_placements: { id: string; placement_code: string; device_target: string; language_code: string | null }[] };
const empty = { id: "", placement: "", name: "", code: "", slot: "article_inline" as Slot, device: "all", language: "" };
const input = "w-full rounded border border-line bg-white p-3";

export function Ads({ userId }: { userId: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [settings, setSettings] = useState<AdSettings>(defaultSettings);
  const [form, setForm] = useState(empty);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [a, s] = await Promise.all([
      supabase().from("advertisements").select("id,name,status,ad_code,ad_placements(id,placement_code,device_target,language_code)").order("created_at"),
      supabase().from("site_settings").select("setting_value").eq("setting_key", "ads").maybeSingle(),
    ]);
    if (a.error || s.error) return setMessage((a.error ?? s.error)!.message);
    setRows(a.data as unknown as Row[]);
    setSettings({ ...defaultSettings, ...(s.data?.setting_value as Partial<AdSettings> | undefined) });
  }, []);
  useEffect(() => void load(), [load]);

  async function run(work: () => PromiseLike<{ error: { message: string } | null }>, done: string) {
    setBusy(true);
    const { error } = await work();
    setMessage(error ? error.message : done);
    await load();
    setBusy(false);
    return !error;
  }

  const saveSettings = (next: AdSettings) => {
    setSettings(next);
    void run(() => supabase().from("site_settings").upsert({ setting_key: "ads", setting_value: next, is_public: true, updated_by: userId, updated_at: new Date().toISOString() }), "Saved. Site पर 1 मिनट में दिखेगा।");
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const db = supabase();
    const ad = { name: form.name.trim(), ad_code: form.code.trim() };
    const place = { placement_code: form.slot, device_target: form.device, language_code: form.language || null };
    const ok = await run(async () => {
      let id = form.id;
      if (id) {
        const u = await db.from("advertisements").update({ ...ad, updated_at: new Date().toISOString() }).eq("id", id);
        if (u.error) return u;
      } else {
        const added = await db.from("advertisements").insert({ ...ad, provider: "adsterra", status: "active", created_by: userId }).select("id").single();
        if (added.error) return added;
        id = added.data.id;
      }
      return form.placement ? db.from("ad_placements").update(place).eq("id", form.placement) : db.from("ad_placements").insert({ ...place, advertisement_id: id });
    }, "Ad save हो गया। Site पर 1 मिनट में दिखेगा।");
    if (ok) {
      setForm(empty);
      setPreview("");
    }
  }

  const remove = (row: Row) => confirm(`"${row.name}" हटाएँ?`) && run(async () => {
    const p = await supabase().from("ad_placements").delete().eq("advertisement_id", row.id);
    return p.error ? p : supabase().from("advertisements").delete().eq("id", row.id);
  }, "Ad हट गया।");

  return (
    <div className="grid gap-4">
      {message && <p role="status" className="rounded border border-line bg-white p-3 text-sm font-semibold">{message}</p>}
      <section className="grid gap-3 rounded border border-line bg-white p-4">
        <label className="flex items-center justify-between gap-2 font-semibold">सारे ads चालू
          <input type="checkbox" className="h-6 w-6" checked={settings.enabled} disabled={busy} onChange={(e) => saveSettings({ ...settings, enabled: e.target.checked })} />
        </label>
        {([["inline_count", "एक खबर के अंदर कितने ads", [0, 1, 2, 3, 4, 5]], ["every", "कितने paragraph के बाद एक ad", [2, 3, 4, 5, 6]]] as const).map(([key, label, options]) => (
          <label key={key} className="flex items-center justify-between gap-2 text-sm">{label}
            <select className="rounded border border-line bg-white p-2" value={settings[key]} disabled={busy} onChange={(e) => saveSettings({ ...settings, [key]: Number(e.target.value) })}>
              {options.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        ))}
      </section>
      <form onSubmit={save} className="grid gap-3 rounded border border-line bg-white p-4">
        <h2 className="text-lg">{form.id ? "Ad बदलें" : "नया ad"}</h2>
        <input className={input} required maxLength={80} placeholder="नाम (जैसे: Banner 320x50)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <textarea className={`${input} font-mono text-xs`} required rows={5} maxLength={10000} placeholder="Adsterra का पूरा code यहाँ paste करें" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <label className="text-sm font-semibold">कहाँ दिखे
          <select className={input} value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value as Slot })}>
            {Object.entries(slots).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Device" className={input} value={form.device} onChange={(e) => setForm({ ...form, device: e.target.value })}>
            <option value="all">Mobile + Computer</option><option value="mobile">सिर्फ़ Mobile</option><option value="desktop">सिर्फ़ Computer</option>
          </select>
          <select aria-label="Language" className={input} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
            <option value="">हिन्दी + English</option><option value="hi">सिर्फ़ हिन्दी</option><option value="en">सिर्फ़ English</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn flex-1" disabled={!form.code.trim()} onClick={() => setPreview(form.code)}>Preview</button>
          <button type="submit" className="btn flex-1 !bg-accent !text-white" disabled={busy}>Save</button>
          {form.id && <button type="button" className="btn" onClick={() => { setForm(empty); setPreview(""); }}>✕</button>}
        </div>
        {preview && <AdFrame key={preview} code={preview} label="Preview" />}
      </form>
      {rows.map((row) => {
        const p = row.ad_placements[0];
        const on = row.status === "active";
        return (
          <article key={row.id} className="flex items-center gap-2 rounded border border-line bg-white p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{row.name}</p>
              <p className="text-xs text-muted">{slots[p?.placement_code as Slot] ?? "जगह तय नहीं"}</p>
            </div>
            <button className="btn !px-3 text-sm" disabled={busy} aria-pressed={on} onClick={() => run(() => supabase().from("advertisements").update({ status: on ? "paused" : "active" }).eq("id", row.id), on ? "Ad बंद किया।" : "Ad चालू किया।")}>{on ? "🟢 चालू" : "⚪ बंद"}</button>
            <button className="btn !px-3" aria-label={`Edit ${row.name}`} onClick={() => { setForm({ id: row.id, placement: p?.id ?? "", name: row.name, code: row.ad_code ?? "", slot: (p?.placement_code ?? "article_inline") as Slot, device: p?.device_target ?? "all", language: p?.language_code ?? "" }); setPreview(""); scrollTo({ top: 0, behavior: "smooth" }); }}>✏️</button>
            <button className="btn !px-3" aria-label={`Delete ${row.name}`} disabled={busy} onClick={() => remove(row)}>🗑</button>
          </article>
        );
      })}
    </div>
  );
}
