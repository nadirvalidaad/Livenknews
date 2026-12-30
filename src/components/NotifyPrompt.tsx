"use client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { call, defaults, enable, load, save, token, type Prefs } from "@/lib/push";
import type { Lang } from "@/lib/i18n";

type Follow = { kind: "categories" | "locations"; id: string };
type Step = "ask" | "busy" | "done" | "denied" | "ios" | "unsupported" | "soon" | "fail";

const OPEN = "nk-push-open";
const CHANGED = "nk-push-changed";
const open = (follow?: Follow) => window.dispatchEvent(new CustomEvent(OPEN, { detail: follow }));
const isOn = () => {
  try {
    return "Notification" in window && Notification.permission === "granted" && Boolean(localStorage.getItem("nk-push-sub"));
  } catch {
    return false;
  }
};
const current = async () => (await call<{ prefs: Prefs | null }>({ action: "get", token: token() })).prefs ?? defaults;

/** "Not now" is respected: 3 days, then 14, then 60. */
function snooze() {
  try {
    const n = Number(localStorage.getItem("nk-push-no") ?? 0);
    localStorage.setItem("nk-push-no", String(n + 1));
    localStorage.setItem("nk-push-later", String(Date.now() + [3, 14, 60][Math.min(n, 2)] * 86400000));
  } catch {}
}

export function BellButton({ lang }: { lang: Lang }) {
  const router = useRouter();
  return (
    <button type="button" aria-label={lang === "hi" ? "Notification" : "Notifications"} className="px-1 text-base"
      onClick={() => (isOn() ? router.push(`/${lang}/notifications`) : open())}>🔔</button>
  );
}

export function FollowButton({ lang, kind, id }: { lang: Lang } & Follow) {
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const refresh = () => { if (isOn()) void current().then((p) => setFollowing(p[kind].includes(id))).catch(() => {}); };
    refresh();
    window.addEventListener(CHANGED, refresh);
    return () => window.removeEventListener(CHANGED, refresh);
  }, [kind, id]);
  async function toggle() {
    if (!isOn()) return open({ kind, id });
    setBusy(true);
    try {
      const p = await current();
      const next = p[kind].includes(id) ? p[kind].filter((x) => x !== id) : [...p[kind], id];
      await save({ ...p, [kind]: next }, localStorage.getItem("nk-push-sub"));
      setFollowing(next.includes(id));
    } catch {} finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" aria-pressed={following} disabled={busy} onClick={toggle} className={`${following ? "btn-primary" : "btn"} mb-3 !min-h-9 text-sm`}>
      {following ? (lang === "hi" ? "✓ Following" : "✓ Following") : (lang === "hi" ? "🔔 Follow करें" : "🔔 Follow")}
    </button>
  );
}

const words = {
  hi: {
    ask: ["अगली बड़ी खबर छूटे नहीं", "खबर छपते ही आपके फोन पर। मुफ़्त, बिना नाम या नंबर।"],
    follow: ["इसकी हर खबर सबसे पहले", "एक tap, और नई खबर सीधे आपके फोन पर।"],
    yes: "हाँ, खबर भेजें", allow: "अब ऊपर आए box में “Allow” दबाएँ…", later: "अभी नहीं", note: "जब चाहें एक tap में बंद करें।",
    done: ["हो गया ✓", "अब बड़ी खबर आप तक खुद पहुँचेगी।"], mine: "अपनी पसंद चुनें", ok: "ठीक है",
    denied: ["Notification block है", "Address bar का ताला 🔒 → Permissions → Notifications → Allow करें।"],
    ios: ["iPhone पर एक कदम और", "Share ⬆️ → Add to Home Screen करें, फिर उस app में 🔔 दबाएँ।"],
    unsupported: ["यह browser notification नहीं देता", "Website को Chrome में खोलकर 🔔 दबाएँ।"],
    soon: ["जल्द शुरू होगा", "Notification सेवा अभी तैयार हो रही है।"],
    fail: ["चालू नहीं हो पाया", "Internet या ad blocker देखें और दोबारा कोशिश करें।"], retry: "दोबारा कोशिश करें",
  },
  en: {
    ask: ["Don't miss the next big story", "On your phone as soon as it is published. Free, no name or number."],
    follow: ["Be first on this", "One tap, and new stories reach your phone."],
    yes: "Yes, send me news", allow: "Now tap “Allow” in the box above…", later: "Not now", note: "Turn off any time with one tap.",
    done: ["Done ✓", "Big news will now come to you."], mine: "Choose what you get", ok: "OK",
    denied: ["Notifications are blocked", "Tap the lock 🔒 in the address bar → Permissions → Notifications → Allow."],
    ios: ["One more step on iPhone", "Share ⬆️ → Add to Home Screen, then tap 🔔 inside that app."],
    unsupported: ["This browser has no notifications", "Open the site in Chrome and tap 🔔."],
    soon: ["Coming soon", "The notification service is being set up."],
    fail: ["Could not turn on", "Check your internet or ad blocker and try again."], retry: "Try again",
  },
};

/** One sheet, one tap: the browser's own question opens right here, with no page change. */
export function NotifyPrompt({ lang }: { lang: Lang }) {
  const t = words[lang];
  const path = usePathname();
  const [step, setStep] = useState<Step | null>(null);
  const [follow, setFollow] = useState<Follow>();
  const [appId, setAppId] = useState<string | null>(null);

  const config = useCallback(async () => {
    const id = (await call<{ appId: string | null }>({ action: "config" })).appId;
    setAppId(id);
    return id;
  }, []);

  const show = useCallback(async (f?: Follow) => {
    setFollow(f);
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return setStep(/iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "unsupported");
    if (Notification.permission === "denied") return setStep("denied");
    try {
      setStep((await config()) ? "ask" : "soon");
    } catch {
      setStep("fail");
    }
  }, [config]);

  useEffect(() => {
    const onOpen = (e: Event) => void show((e as CustomEvent<Follow | undefined>).detail);
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, [show]);

  // Asked by itself only once the reader is actually reading a story: a third of the way down, or after 20 seconds.
  useEffect(() => {
    void (navigator as { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => {});
    setStep(null);
    try {
      if (!path.includes("/article/") || !("Notification" in window) || Notification.permission !== "default" || Number(localStorage.getItem("nk-push-later") ?? 0) > Date.now()) return;
    } catch {
      return;
    }
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      void config().then((id) => { if (id) { setFollow(undefined); setStep((s) => s ?? "ask"); } }).catch(() => {});
    };
    const onScroll = () => { if (scrollY > (document.documentElement.scrollHeight - innerHeight) / 3) fire(); };
    const timer = setTimeout(fire, 20000);
    addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); removeEventListener("scroll", onScroll); };
  }, [path, config]);

  async function turnOn() {
    if (!appId) return setStep("fail");
    // Asked first, straight from the tap, so the browser accepts it.
    const asked = Notification.requestPermission();
    setStep("busy");
    try {
      const answer = await asked;
      if (answer !== "granted") {
        snooze();
        return setStep(answer === "denied" ? "denied" : null);
      }
      const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 20000));
      const id = await Promise.race([load(appId).then(enable), limit]);
      if (!id) return setStep("fail");
      const p = await current();
      if (follow && !p[follow.kind].includes(follow.id)) p[follow.kind] = [...p[follow.kind], follow.id];
      await save(p, id);
      window.dispatchEvent(new Event(CHANGED));
      setStep("done");
    } catch {
      setStep("fail");
    }
  }

  if (!step || path.endsWith("/notifications")) return null;
  const [title, text] = step === "busy" ? [t.allow, ""] : step === "ask" ? (follow ? t.follow : t.ask) : t[step];
  const close = () => { if (step === "ask") snooze(); setStep(null); };
  return (
    <aside role="dialog" aria-label={title} className="fixed inset-x-3 bottom-20 z-30 mx-auto max-w-md rounded-xl border border-line border-t-4 border-t-accent bg-white p-5 shadow-2xl md:bottom-4">
      <p className="text-lg font-bold leading-snug">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      {(step === "ask" || step === "fail") && (
        <>
          <button type="button" className="btn-primary mt-4 w-full !min-h-12 !border-accent !bg-accent !text-base" onClick={step === "ask" ? turnOn : () => void show(follow)}>
            {step === "ask" ? `🔔 ${t.yes}` : t.retry}
          </button>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
            <span>{step === "ask" ? t.note : ""}</span>
            <button type="button" className="min-h-9 shrink-0 px-1 underline" onClick={close}>{t.later}</button>
          </div>
        </>
      )}
      {step !== "ask" && step !== "fail" && step !== "busy" && (
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-primary flex-1" onClick={close}>{t.ok}</button>
          {step === "done" && <Link href={`/${lang}/notifications`} className="btn" onClick={() => setStep(null)}>{t.mine}</Link>}
        </div>
      )}
    </aside>
  );
}
