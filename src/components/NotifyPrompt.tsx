"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";

/** A quiet, dismissible invitation on story pages. It never asks the browser for permission itself. */
export function NotifyPrompt({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => {
    void (navigator as { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => {});
    try {
      setShow(path.includes("/article/") && "Notification" in window && Notification.permission === "default" && !localStorage.getItem("nk-push-later"));
    } catch {
      setShow(false);
    }
  }, [path]);
  if (!show) return null;
  const later = () => { try { localStorage.setItem("nk-push-later", "1"); } catch {} setShow(false); };
  return (
    <aside className="fixed inset-x-3 bottom-20 z-30 mx-auto max-w-md rounded-lg border border-line border-t-4 border-t-accent bg-white p-4 shadow-2xl md:bottom-4">
      <p className="font-semibold">{lang === "hi" ? "अब हर जरूरी खबर सीधे आपके फोन पर।" : "Important news, straight to your phone."}</p>
      <div className="mt-3 flex gap-2">
        <Link href={`/${lang}/notifications`} onClick={() => setShow(false)} className="btn-primary flex-1">{lang === "hi" ? "देखें" : "Set up"}</Link>
        <button type="button" className="btn" onClick={later}>{lang === "hi" ? "बाद में" : "Later"}</button>
      </div>
    </aside>
  );
}
