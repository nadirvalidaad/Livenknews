"use client";
import { useEffect, useRef, useState } from "react";
import type { Ad } from "@/lib/ads";

// Reports its own height, so the box fits whatever size the ad turns out to be.
const report = "<script>new ResizeObserver(function(){parent.postMessage({adHeight:document.body.scrollHeight},'*')}).observe(document.body)</script>";

/**
 * Third-party ad code runs in a sandbox WITHOUT allow-same-origin: it can never read
 * the site's storage, including a signed-in newsroom session. Do not add that flag.
 */
export function AdFrame({ code, device = "all", label }: { code: string; device?: Ad["device"]; label: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    // Decided on the reader's screen, so a hidden ad is never loaded or counted.
    const wide = matchMedia("(min-width: 768px)").matches;
    // Reels cover the page, so an ad underneath would be counted without being seen.
    if (location.pathname.endsWith("/reels")) return;
    setShow(device === "all" || (device === "desktop") === wide);
    const listen = (e: MessageEvent) => {
      const h = Number(e.data?.adHeight);
      if (e.source === frame.current?.contentWindow && h > 0) setHeight(Math.min(h, 800));
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [device]);
  if (!show) return null;
  return (
    <aside className="my-5 text-center">
      <span className="text-[0.65rem] uppercase tracking-widest text-muted">{label}</span>
      <iframe
        ref={frame} title={label} scrolling="no"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        srcDoc={`<!doctype html><meta charset="utf-8"><base target="_blank"><body style="margin:0;display:flex;flex-direction:column;align-items:center">${code}${report}`}
        style={{ height: height || 100 }} className="block w-full border-0"
      />
    </aside>
  );
}
