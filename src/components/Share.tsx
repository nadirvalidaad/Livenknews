"use client";
import { useState } from "react";

export function Share({ title, url, label, copied }: { title: string; url: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setDone(true);
      }
    } catch {
      // Closing the share sheet is not an error.
    }
  }
  return (
    <div className="my-4 flex flex-wrap gap-3 text-sm font-semibold">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className="bg-[#128c4a] px-4 py-2 text-white">WhatsApp</a>
      <button type="button" onClick={share} className="btn">{done ? copied : label}</button>
    </div>
  );
}
