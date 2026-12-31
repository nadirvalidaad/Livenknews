/* Plain <img>: the files are small, already optimised, and need no image service. */
/* eslint-disable @next/next/no-img-element */

/** Square NK icon for small spots. */
export function Mark({ className = "h-9" }: { className?: string }) {
  return <img src="/icon-192.png" alt="" aria-hidden width={192} height={192} className={`aspect-square w-auto shrink-0 rounded ${className}`} />;
}

export function Logo({ tagline, className = "h-14" }: { tagline?: string; className?: string }) {
  return (
    <span className="grid justify-items-center gap-0.5">
      <img src="/logo.webp" alt="LIVE NK NEWS" width={480} height={226} className={`w-auto ${className}`} />
      {tagline && <span className="text-[0.62rem] font-semibold tracking-wide opacity-70">{tagline}</span>}
    </span>
  );
}
