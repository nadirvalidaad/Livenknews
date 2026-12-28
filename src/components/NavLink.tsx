"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, className = "", active = "", children }: { href: string; className?: string; active?: string; children: React.ReactNode }) {
  const current = decodeURIComponent(usePathname()) === decodeURIComponent(href);
  return <Link href={href} aria-current={current ? "page" : undefined} className={`${className} ${current ? active : ""}`}>{children}</Link>;
}

/** Switches edition while staying on lists; a translated story has its own link on the article page. */
export function EditionLink({ to, className, children }: { to: "hi" | "en"; className?: string; children: React.ReactNode }) {
  const path = usePathname();
  const keep = /^\/(hi|en)(\/(latest|reels|sections|states|saved|search|about|contact|privacy|terms|editorial-policy|corrections|grievance|advertising)|\/category\/[^/]+)?$/.test(path);
  return <Link href={keep ? path.replace(/^\/(hi|en)/, `/${to}`) : `/${to}`} lang={to} className={className}>{children}</Link>;
}
