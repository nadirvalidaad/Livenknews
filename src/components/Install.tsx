"use client";
import { useEffect, useState } from "react";
import { text, type Lang } from "@/lib/i18n";
import { Icon } from "./Icons";
import { Mark } from "./Logo";

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global {
  interface Window { nkPrompt?: Prompt | null }
}

/** The browser can offer installation before React is ready, so it is caught by this early script. */
export const catchPrompt = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.nkPrompt=e;dispatchEvent(new Event("nkprompt"))})`;

export function Install({ lang }: { lang: Lang }) {
  const t = text[lang];
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    setShow(!installed);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const done = () => setShow(false);
    addEventListener("appinstalled", done);
    return () => removeEventListener("appinstalled", done);
  }, []);

  async function install() {
    const prompt = window.nkPrompt;
    // No prompt available (iPhone, or a browser that hides it): explain the manual way.
    if (!prompt) return document.getElementById("install")?.showPopover();
    await prompt.prompt();
    window.nkPrompt = null; // A prompt can be used only once.
    if ((await prompt.userChoice).outcome === "accepted") setShow(false);
  }

  if (!show) return null;
  return (
    <>
      <button type="button" onClick={install} className="flex items-center gap-1 rounded-sm bg-accent px-2.5 py-0.5 font-bold text-white">
        <Icon name="download" className="h-3.5 w-3.5" />{t.install}
      </button>
      <div id="install" popover="auto" className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-2xl border-t-4 border-accent bg-white p-5 text-ink shadow-2xl backdrop:bg-navy/60 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-2xl">
        <div className="mb-3 flex items-center gap-3">
          <Mark className="h-9" />
          <p className="flex-1 text-base font-bold">{t.installTitle}</p>
          <button type="button" popoverTarget="install" popoverTargetAction="hide" aria-label={t.close} className="p-2"><Icon name="close" /></button>
        </div>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {(ios ? [t.ios1, t.ios2, t.ios3] : [t.menu1, t.menu2, t.menu3]).map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>
    </>
  );
}
