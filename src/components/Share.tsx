"use client";
import { useState } from "react";
import { Icon } from "./Icons";

export function Share({ title, url, label, copied }: { title: string; url: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  const full = () => new URL(url, location.origin).href;
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url: full() });
      else {
        await navigator.clipboard.writeText(full());
        setDone(true);
      }
    } catch {
      // Closing the share sheet is not an error.
    }
  }
  return (
    <>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className="btn !border-[#128c4a] !bg-[#128c4a] !text-white">WhatsApp</a>
      <button type="button" onClick={share} className="btn"><Icon name="share" className="h-4 w-4" />{done ? copied : label}</button>
    </>
  );
}
