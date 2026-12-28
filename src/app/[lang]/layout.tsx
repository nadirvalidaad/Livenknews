import "@fontsource/source-serif-4/700.css";
import "@fontsource/noto-serif-devanagari/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "../globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Menu, MenuButton } from "@/components/SiteNav";
import { getCategories } from "@/lib/data";
import { pages } from "@/lib/pages";
import { text, toLang } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "LIVE NK NEWS", template: "%s | LIVE NK NEWS" },
  robots: { index: false, follow: false }, // switch on at launch
};

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const categories = await getCategories();
  const top = categories.filter((c) => !c.parent_id);
  const tab = "flex flex-col items-center gap-0.5 py-2";
  const other = lang === "hi" ? "en" : "hi";
  return (
    <html lang={lang}>
      <body className="pb-16 md:pb-0">
        <header className="bg-navy text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
            <div className="flex items-center gap-3">
              <MenuButton label={t.menu} />
              <Link href={`/${lang}`} className="flex items-center gap-1.5 font-head text-xl font-bold tracking-tight">
                LIVE <span className="bg-accent px-1.5 py-0.5 leading-none">NK</span> NEWS
              </Link>
            </div>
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
        <Menu lang={lang} categories={categories} />
        <main className="mx-auto min-h-[60vh] max-w-6xl px-4 py-6">{children}</main>
        <footer className="border-t border-line px-4 py-8 text-center text-sm text-muted">
          <p className="font-head font-bold text-navy">LIVE NK NEWS</p>
          <p>{t.tagline}</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2">
            {Object.entries(pages).map(([slug, p]) => <li key={slug}><Link href={`/${lang}/${slug}`}>{p[lang].title}</Link></li>)}
          </ul>
        </footer>
        <nav className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t border-line bg-white text-xs text-navy md:hidden">
          <Link href={`/${lang}`} className={tab}><span aria-hidden className="text-xl leading-6">⌂</span>{t.home}</Link>
          <Link href={`/${lang}#states`} className={tab}><span aria-hidden className="text-xl leading-6">◎</span>{t.statesShort}</Link>
          <Link href={`/${lang}/search`} className={tab}><span aria-hidden className="text-xl leading-6">⌕</span>{t.search}</Link>
          <div className={tab}><MenuButton label={t.menu} /><span aria-hidden>{t.menu}</span></div>
        </nav>
      </body>
    </html>
  );
}
