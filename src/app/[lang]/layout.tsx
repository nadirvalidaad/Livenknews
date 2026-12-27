import "@fontsource/source-serif-4/700.css";
import "@fontsource/noto-serif-devanagari/700.css";
import "../globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "LIVE NK NEWS", template: "%s | LIVE NK NEWS" },
  robots: { index: false, follow: false }, // switch on at launch
};

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const top = (await getCategories()).filter((c) => !c.parent_id);
  const other = lang === "hi" ? "en" : "hi";
  return (
    <html lang={lang}>
      <body>
        <header className="bg-navy text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
            <Link href={`/${lang}`} className="font-head text-2xl font-bold tracking-tight">LIVE <span className="text-red-400">NK</span> NEWS</Link>
            <div className="flex gap-4 text-sm">
              <Link href={`/${lang}/search`}>{t.search}</Link>
              <Link href={`/${other}`} lang={other}>{other === "hi" ? "हिन्दी" : "English"}</Link>
            </div>
          </div>
          <nav className="mx-auto flex max-w-6xl gap-5 overflow-x-auto whitespace-nowrap border-t border-white/15 px-4 py-2 text-sm">
            <Link href={`/${lang}`}>{t.home}</Link>
            {top.map((c) => <Link key={c.id} href={`/${lang}/category/${c.slug}`}>{lang === "hi" ? c.name_hi : c.name_en}</Link>)}
          </nav>
        </header>
        <main className="mx-auto min-h-[60vh] max-w-6xl px-4 py-6">{children}</main>
        <footer className="border-t border-line px-4 py-8 text-center text-sm text-muted">
          <p className="font-head font-bold text-navy">LIVE NK NEWS</p>
          <p>{t.tagline}</p>
        </footer>
      </body>
    </html>
  );
}
