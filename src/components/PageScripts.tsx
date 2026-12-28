"use client";
import { useEffect } from "react";

const session = /^sb-.+-auth-token/;
const signedIn = () => Object.keys(localStorage).some((k) => session.test(k));

/**
 * Popunder / social-bar codes must run in the page itself, so unlike AdFrame they CAN read
 * this site's storage. They are therefore never loaded in a browser holding a newsroom session.
 * This lowers the risk; it does not remove it.
 */
export function PageScripts({ codes }: { codes: string[] }) {
  const all = codes.join("\n");
  useEffect(() => {
    if (!all || document.documentElement.dataset.pageAds) return;
    try {
      if (signedIn()) return;
    } catch {
      return;
    }
    document.documentElement.dataset.pageAds = "1";
    // A sign-in from another tab: restart this page without the ad code.
    addEventListener("storage", (e) => e.key && session.test(e.key) && e.newValue && location.reload());
    document.body.append(document.createRange().createContextualFragment(all));
  }, [all]);
  return null;
}
