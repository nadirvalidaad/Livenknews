"use client";
import { useEffect, useRef, useState } from "react";
import { call, defaults, disable, enable, load, save, token, type Prefs } from "@/lib/push";
import type { Lang } from "@/lib/i18n";

type Item = { id: string; name_hi: string; name_en: string };

const words = {
  hi: {
    title: "अब हर जरूरी खबर सीधे आपके फोन पर।", intro: "नई और ब्रेकिंग खबर आते ही सूचना। जब चाहें बदलें या बंद करें। नाम, नंबर या email नहीं माँगा जाता।",
    all: "सभी खबरें", breaking: "ब्रेकिंग न्यूज़", cats: "पसंद के विषय", places: "पसंद के इलाके", add: "राज्य या ज़िला जोड़ें…",
    note: "“सभी खबरें” बंद करने पर सिर्फ़ चुने हुए विषय, इलाके और ब्रेकिंग की सूचना आएगी।", quiet: "शांत समय (इस बीच सूचना नहीं आएगी)", from: "से", to: "तक", none: "बंद",
    enable: "🔔 Notification चालू करें", saveb: "पसंद save करें", off: "Notification बंद करें", on: "Notification चालू है ✓", saved: "Save हो गया।", stopped: "Notification बंद कर दी गई।",
    denied: "Browser में Notification block है। Address bar के ताले (🔒) → Permissions → Notifications → Allow करें। खबरें पहले की तरह पढ़ते रहें।",
    ios: "iPhone पर पहले Share ⬆️ → Add to Home Screen करें, फिर वहाँ से app खोलकर चालू करें।", unsupported: "इस browser में notification उपलब्ध नहीं है।",
    soon: "Notification सेवा जल्द शुरू होगी।", fail: "अभी चालू नहीं हो पाया। दोबारा कोशिश करें (ad blocker इसे रोक सकता है)।",
  },
  en: {
    title: "Important news, straight to your phone.", intro: "Get an alert for new and breaking stories. Change or stop any time. No name, number or email is asked.",
    all: "All news", breaking: "Breaking news", cats: "Topics you follow", places: "Places you follow", add: "Add a state or district…",
    note: "With “All news” off you get only your topics, places and breaking news.", quiet: "Quiet hours (no alerts)", from: "From", to: "To", none: "Off",
    enable: "🔔 Enable notifications", saveb: "Save preferences", off: "Turn notifications off", on: "Notifications are on ✓", saved: "Saved.", stopped: "Notifications turned off.",
    denied: "Notifications are blocked in your browser. Tap the lock (🔒) in the address bar → Permissions → Notifications → Allow. You can keep reading as usual.",
    ios: "On iPhone: Share ⬆️ → Add to Home Screen first, then open the app and enable.", unsupported: "This browser does not support notifications.",
    soon: "Notifications are coming soon.", fail: "Could not turn on. Please try again (an ad blocker can stop it).",
  },
};

export function NotificationSettings({ lang, categories, places }: { lang: Lang; categories: Item[]; places: Item[] }) {
  const t = words[lang];
  const [prefs, setPrefs] = useState<Prefs>(defaults);
  const [state, setState] = useState<"loading" | "ready" | "soon" | "unsupported" | "ios">("loading");
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const sdk = useRef<Awaited<ReturnType<typeof load>> | null>(null);
  const name = (x: Item) => (lang === "hi" ? x.name_hi : x.name_en);

  useEffect(() => {
    const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return setState(iphone ? "ios" : "unsupported");
    void (async () => {
      try {
        const [{ appId }, mine] = await Promise.all([call<{ appId: string | null }>({ action: "config" }), call<{ prefs: Prefs | null }>({ action: "get", token: token() })]);
        if (!appId) return setState("soon");
        sdk.current = await load(appId);
        const next = mine.prefs ?? defaults;
        // A "Follow" button elsewhere arrives here with the item preselected.
        const q = new URLSearchParams(location.search);
        const c = q.get("c"), l = q.get("l");
        setPrefs({ ...next, categories: c && !next.categories.includes(c) ? [...next.categories, c] : next.categories, locations: l && !next.locations.includes(l) ? [...next.locations, l] : next.locations });
        setOn(Boolean(mine.prefs?.active && sdk.current.User.PushSubscription.optedIn && Notification.permission === "granted"));
        setState("ready");
      } catch {
        setMessage(t.fail);
        setState("ready");
      }
    })();
  }, [t.fail]);

  async function run(job: () => Promise<string>) {
    setBusy(true);
    setMessage("");
    try {
      setMessage(await job());
    } catch {
      setMessage(t.fail);
    } finally {
      setBusy(false);
    }
  }

  const turnOn = () => run(async () => {
    const id = sdk.current ? await enable(sdk.current) : null;
    if (!id) return Notification.permission === "denied" ? t.denied : t.fail;
    await save(prefs, id);
    setOn(true);
    return t.on;
  });
  const update = () => run(async () => { await save(prefs, on ? sdk.current?.User.PushSubscription.id : null); return t.saved; });
  const turnOff = () => run(async () => { if (sdk.current) await disable(sdk.current); setOn(false); return t.stopped; });
  const flip = (key: "categories" | "locations", id: string) => setPrefs((p) => ({ ...p, [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id] }));
  const chip = (active: boolean) => `rounded-full border px-3.5 py-2 text-sm font-semibold ${active ? "border-navy bg-navy text-white" : "border-line bg-white"}`;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="border-l-4 border-accent pl-3 text-2xl leading-snug">{t.title}</h1>
      <p className="mt-2 text-sm text-muted">{t.intro}</p>
      {state === "soon" && <p className="mt-5 border border-line bg-white p-4">{t.soon}</p>}
      {state === "unsupported" && <p className="mt-5 border border-line bg-white p-4">{t.unsupported}</p>}
      {state === "ios" && <p className="mt-5 border border-line bg-white p-4">{t.ios}</p>}
      {state === "loading" && <p className="mt-5 text-muted">…</p>}
      {state === "ready" && (
        <div className="mt-5 grid gap-5">
          <div className="divide-y divide-line border border-line bg-white px-4">
            {([["all_news", t.all], ["breaking", t.breaking]] as const).map(([key, label]) => (
              <label key={key} className="flex min-h-12 items-center justify-between font-semibold">{label}
                <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={prefs[key]} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })} />
              </label>
            ))}
          </div>
          <p className="-mt-3 text-xs text-muted">{t.note}</p>
          <section>
            <h2 className="mb-2 text-lg">{t.cats}</h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => <button key={c.id} type="button" aria-pressed={prefs.categories.includes(c.id)} className={chip(prefs.categories.includes(c.id))} onClick={() => flip("categories", c.id)}>{name(c)}</button>)}
            </div>
          </section>
          <section>
            <h2 className="mb-2 text-lg">{t.places}</h2>
            <div className="mb-2 flex flex-wrap gap-2">
              {places.filter((p) => prefs.locations.includes(p.id)).map((p) => <button key={p.id} type="button" className={chip(true)} onClick={() => flip("locations", p.id)}>{name(p)} ✕</button>)}
            </div>
            <select className="field w-full" aria-label={t.places} value="" onChange={(e) => e.target.value && !prefs.locations.includes(e.target.value) && flip("locations", e.target.value)}>
              <option value="">{t.add}</option>
              {places.map((p) => <option key={p.id} value={p.id}>{name(p)}</option>)}
            </select>
          </section>
          <section>
            <h2 className="mb-2 text-lg">{t.quiet}</h2>
            <div className="grid grid-cols-2 gap-2">
              {([["quiet_from", t.from], ["quiet_to", t.to]] as const).map(([key, label]) => (
                <label key={key} className="grid gap-1 text-sm">{label}
                  <select className="field" value={prefs[key] ?? ""} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.value === "" ? null : Number(e.target.value) })}>
                    <option value="">{t.none}</option>
                    {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
                  </select>
                </label>
              ))}
            </div>
          </section>
          {on ? (
            <>
              <button type="button" className="btn-primary" disabled={busy} onClick={update}>{t.saveb}</button>
              <button type="button" className="btn" disabled={busy} onClick={turnOff}>{t.off}</button>
            </>
          ) : <button type="button" className="btn-primary !min-h-12 !border-accent !bg-accent" disabled={busy} onClick={turnOn}>{busy ? "…" : t.enable}</button>}
        </div>
      )}
      {message && <p role="status" className="mt-4 font-semibold">{message}</p>}
    </div>
  );
}
