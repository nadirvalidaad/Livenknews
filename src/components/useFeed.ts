"use client";
import { useRef, useState } from "react";
import type { Article } from "@/lib/data";
import type { Lang } from "@/lib/i18n";

/** Loads further batches. `start` is how many stories the server already used. */
export function useFeed(lang: Lang, start: number, first: Article[] = [], done = false) {
  const [items, setItems] = useState(first);
  const [state, setState] = useState<"" | "busy" | "failed" | "done">(done ? "done" : "");
  const offset = useRef(start);
  const busy = useRef(false);
  async function more() {
    if (busy.current) return;
    busy.current = true;
    setState("busy");
    try {
      const res = await fetch(`/feed?lang=${lang}&offset=${offset.current}`);
      if (!res.ok) throw new Error(String(res.status));
      const next = ((await res.json()) as { items: Article[] }).items;
      offset.current += next.length;
      // A story published meanwhile shifts the list, so repeats are dropped.
      setItems((have) => [...have, ...next.filter((n) => !have.some((h) => h.id === n.id))]);
      setState(next.length < 20 ? "done" : "");
    } catch {
      setState("failed");
    }
    busy.current = false;
  }
  return { items, state, more };
}
