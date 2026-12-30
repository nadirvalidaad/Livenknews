// Reader notifications. The OneSignal SDK is loaded only after a reader asks to turn them on, or on the settings screen.
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export type Prefs = { active?: boolean; all_news: boolean; breaking: boolean; categories: string[]; locations: string[]; quiet_from: number | null; quiet_to: number | null };
export const defaults: Prefs = { all_news: true, breaking: true, categories: [], locations: [], quiet_from: null, quiet_to: null };

type OneSignal = {
  init(o: Record<string, unknown>): Promise<void>;
  Notifications: { permission: boolean; requestPermission(): Promise<unknown> };
  User: { PushSubscription: { id?: string | null; optedIn?: boolean; optIn(): Promise<void>; optOut(): Promise<void> } };
};
declare global {
  interface Window { OneSignalDeferred?: ((o: OneSignal) => void)[] }
}

export async function call<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${base}/functions/v1/push`, { method: "POST", headers: { "Content-Type": "application/json", apikey, Authorization: `Bearer ${apikey}` }, body: JSON.stringify(body) });
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer) throw new Error(answer?.error ?? "Network error");
  return answer as T;
}

export function token() {
  let t = localStorage.getItem("nk-push");
  if (!t) {
    t = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("nk-push", t);
  }
  return t;
}

let sdk: Promise<OneSignal> | null = null;
export function load(appId: string) {
  sdk ??= new Promise<OneSignal>((resolve, reject) => {
    (window.OneSignalDeferred ??= []).push((o) => {
      o.init({ appId, serviceWorkerPath: "push/onesignal/OneSignalSDKWorker.js", serviceWorkerParam: { scope: "/push/onesignal/" } }).then(() => resolve(o), reject);
    });
    const script = document.createElement("script");
    script.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    script.defer = true;
    script.onerror = () => { sdk = null; reject(new Error("blocked")); };
    document.head.append(script);
  });
  return sdk;
}

export function save(prefs: Prefs, subscriptionId?: string | null) {
  const ua = navigator.userAgent;
  const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
  return call<{ prefs: Prefs }>({
    action: "save", token: token(), prefs, subscription_id: subscriptionId ?? undefined,
    source: installed ? "installed-pwa" : "website",
    platform: /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iOS" : /windows/i.test(ua) ? "Windows" : /mac/i.test(ua) ? "Mac" : "Other",
    browser: /edg\//i.test(ua) ? "Edge" : /samsung/i.test(ua) ? "Samsung" : /firefox/i.test(ua) ? "Firefox" : /chrome|crios/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : "Other",
  });
}

/** Must be called straight from a tap: browsers ignore permission requests otherwise. */
export async function enable(o: OneSignal) {
  await o.Notifications.requestPermission();
  if (!o.Notifications.permission) return null;
  await o.User.PushSubscription.optIn();
  for (let i = 0; i < 40 && !o.User.PushSubscription.id; i++) await new Promise((r) => setTimeout(r, 250));
  const id = o.User.PushSubscription.id ?? null;
  if (id) localStorage.setItem("nk-push-sub", id);
  return id;
}

export async function disable(o: OneSignal) {
  await o.User.PushSubscription.optOut();
  localStorage.removeItem("nk-push-sub");
  await call({ action: "unsubscribe", token: token() });
}
