"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icons";

/** Applies the saved or system theme before the page is painted, so it never flashes. */
export const themeScript = `try{var t=localStorage.getItem("nk-theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")`;

export function ThemeToggle({ label }: { label: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("nk-theme", next); } catch {}
    setDark(!dark);
  }
  return (
    <button type="button" onClick={toggle} aria-label={label} aria-pressed={dark} className="rounded-sm border border-white/40 px-1.5 py-0.5">
      <Icon name={dark ? "sun" : "moon"} className="h-4 w-4" />
    </button>
  );
}
