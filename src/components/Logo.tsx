export const markPath = "M6 31V9h6l7 11.5V9h6v22h-6l-7-11.5V31zM29 9h6v8.5L41 9h7l-8 11 8 11h-7l-6-8.500V31h-6z";

/** Original NK monogram. Drawn as paths so it never depends on a font. */
export function Mark({ className = "h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 40" className={className} aria-hidden>
      <rect width="52" height="40" rx="3" fill="#c41e2a" />
      <path fill="#fff" d={markPath} />
    </svg>
  );
}

export function Logo({ tagline, light }: { tagline?: string; light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <Mark className="h-10 w-auto shrink-0" />
      <span className="grid leading-none">
        <span className={`flex items-center gap-1 whitespace-nowrap font-brand text-[1.65rem] font-extrabold uppercase italic leading-none ${light ? "text-white" : "text-navy"}`}>
          <span className="text-accent">Live</span> NK News<span className="live-dot ml-0.5 h-2 w-2 self-start rounded-full bg-accent" aria-hidden />
        </span>
        {tagline && <span className={`mt-0.5 text-[0.65rem] font-semibold tracking-wide ${light ? "text-white/70" : "text-muted"}`}>{tagline}</span>}
      </span>
    </span>
  );
}
