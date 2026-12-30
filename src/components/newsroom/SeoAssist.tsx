"use client";
import { seoChecks, type SeoInput } from "@/lib/seocheck";

/** Live SEO help while writing. It only reads the form; nothing is changed or saved. */
export function SeoAssist(v: SeoInput) {
  const checks = seoChecks(v);
  const left = checks.filter((c) => !c.ok);
  return (
    <details className="rounded border border-line bg-white p-3 text-sm">
      <summary className="cursor-pointer font-semibold">SEO सहायक: {checks.length - left.length}/{checks.length} ठीक</summary>
      <div className="mt-3 border-b border-line pb-3">
        <p className="text-xs text-muted">Google में लगभग ऐसा दिख सकता है</p>
        <p className="mt-1 line-clamp-2 text-base text-[#1a0dab]">{v.seoTitle || v.headline || "Title"}</p>
        <p className="line-clamp-2 text-muted">{v.seoDescription || v.summary || "Description"}</p>
      </div>
      <ul className="mt-2 grid gap-1.5">
        {left.map((c) => <li key={c.label}><b className="text-accent">✕ {c.label}:</b> {c.fix}</li>)}
        {checks.filter((c) => c.ok).map((c) => <li key={c.label} className="text-muted">✓ {c.label}</li>)}
      </ul>
    </details>
  );
}
