import "@fontsource/source-serif-4/700.css";
import "@fontsource/noto-serif-devanagari/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "../globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { NotifyPrompt } from "@/components/NotifyPrompt";
import { PageScripts } from "@/components/PageScripts";
import { getAds } from "@/lib/data";
import { pickAds } from "@/lib/ads";
import { Install } from "@/components/Install";
import { catchPrompt } from "@/lib/install";
import { Icon } from "@/components/Icons";
import { LiveClock } from "@/components/LiveClock";
import { Logo } from "@/components/Logo";
import { EditionLink, NavLink } from "@/components/NavLink";
import { Menu, MenuButton } from "@/components/SiteNav";
import { themeScript, ThemeToggle } from "@/components/ThemeToggle";
import { getCategories } from "@/lib/data";
import { pages } from "@/lib/pages";
import { formatToday, text, toLang } from "@/lib/i18n";
import { descriptions, siteUrl } from "@/lib/seo";

const base: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  manifest: "/manifest.webmanifest",
  verification: { google: "aCeGaABIIuVsa1IRurmoC8dXRoF06crQh4MqYJfQHqA" },
  title: { default: "LIVE NK NEWS", template: "%s | LIVE NK NEWS" },
  openGraph: { siteName: "LIVE NK NEWS", images: ["/og.png"] },
};
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  // Discover के लिए बड़ी photo preview की अनुमति
  return { ...base, description: descriptions[toLang((await params).lang)], robots: { "max-image-preview": "large" } };
}

export const viewport: Viewport = { themeColor: "#0d1830" };

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const categories = await getCategories();
  const pageScripts = pickAds((await getAds()).ads, "page_script", lang).map((a) => a.code);
  const top = categories.filter((c) => !c.parent_id);
  const other = lang === "hi" ? "en" : "hi";
  const section = "shrink-0 border-b-[3px] border-transparent px-3 py-2.5";
  const tab = "flex flex-col items-center gap-0.5 pb-1.5 pt-2";
  const here = "text-accent";
  const site = siteUrl();
  const publisher = { "@context": "https://schema.org", "@graph": [
    { "@type": "NewsMediaOrganization", "@id": `${site}/#publisher`, name: "LIVE NK NEWS", alternateName: "NK News", url: site, logo: { "@type": "ImageObject", url: `${site}/icon-512.png` }, publishingPrinciples: `${site}/${lang}/editorial-policy`, correctionsPolicy: `${site}/${lang}/corrections` },
    { "@type": "WebSite", "@id": `${site}/#website`, name: "LIVE NK NEWS", url: site, inLanguage: ["hi", "en"], publisher: { "@id": `${site}/#publisher` } },
  ] };
  return (
    <html lang={lang} suppressHydrationWarning>
      <body className="pb-16 md:pb-0">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(publisher).replace(/</g, "\\u003c") }} />
        <link rel="alternate" type="application/rss+xml" title="LIVE NK NEWS" href={lang === "hi" ? "/rss" : "/rss?lang=en"} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: catchPrompt }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:block focus:bg-accent focus:p-3 focus:text-white">{t.skip}</a>
        <div className="bg-navy text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1.5 text-xs">
            <div className="flex min-w-0 flex-col sm:flex-row sm:gap-2">
              <span className="truncate">{formatToday(lang)}</span>
              <LiveClock lang={lang} />
            </div>
            <div className="flex items-center gap-2">
            <Install lang={lang} />
            <Link href={`/${lang}/notifications`} aria-label={lang === "hi" ? "Notification सेटिंग" : "Notification settings"} className="px-1 text-base">🔔</Link>
            <ThemeToggle label={t.dark} />
            <EditionLink to={other} className="rounded-sm border border-white/40 px-2.5 py-0.5 font-semibold">{other === "hi" ? "हिन्दी" : "English"}</EditionLink>
            </div>
          </div>
        </div>
        <header className="sticky top-0 z-20 border-b border-line bg-white shadow-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 py-1.5">
            <MenuButton label={t.menu} className="p-2 text-navy" />
            <Link href={`/${lang}`} aria-label="LIVE NK NEWS"><Logo /></Link>
            <Link href={`/${lang}/search`} aria-label={t.search} className="p-2 text-navy"><Icon name="search" className="h-6 w-6" /></Link>
          </div>
          <nav className="scrollbar-none mx-auto flex max-w-6xl overflow-x-auto whitespace-nowrap border-t border-line px-1 text-sm font-semibold">
            <NavLink href={`/${lang}`} className={section} active="!border-accent text-accent">{t.home}</NavLink>
            <NavLink href={`/${lang}/latest`} className={section} active="!border-accent text-accent">{t.latestShort}</NavLink>
            {top.map((c) => <NavLink key={c.id} href={`/${lang}/category/${c.slug}`} className={section} active="!border-accent text-accent">{lang === "hi" ? c.name_hi : c.name_en}</NavLink>)}
          </nav>
        </header>
        <PageScripts codes={pageScripts} />
        <NotifyPrompt lang={lang} />
        <Menu lang={lang} categories={categories} />
        <main id="main" className="mx-auto min-h-[60vh] max-w-6xl px-4 py-5">
          <AdSlot slot="header" lang={lang} />
          {children}
          <AdSlot slot="footer" lang={lang} />
        </main>
        <footer className="mt-10 border-t-4 border-accent bg-navy px-4 py-8 text-sm text-white/75">
          <div className="mx-auto grid max-w-6xl gap-6">
            <div className="justify-self-start"><Logo tagline={t.tagline} className="h-24" /></div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-3 md:flex md:flex-wrap md:gap-x-6">
              <li><Link href={`/${lang}/sections`}>{t.sections}</Link></li>
              <li><Link href={`/${lang}/states`}>{t.statesShort}</Link></li>
              <li><Link href={`/${lang}/team`}>{t.team}</Link></li>
              {Object.entries(pages).map(([slug, p]) => <li key={slug}><Link href={`/${lang}/${slug}`}>{p[lang].title}</Link></li>)}
            </ul>
            <p className="border-t border-white/15 pt-4 text-xs">© {new Date().getFullYear()} LIVE NK NEWS</p>
          </div>
        </footer>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-[0.68rem] font-semibold text-navy md:hidden">
          <NavLink href={`/${lang}`} className={tab} active={here}><Icon name="home" />{t.home}</NavLink>
          <NavLink href={`/${lang}/reels`} className={tab} active={here}><Icon name="reels" />{lang === "hi" ? "रील्स" : "Reels"}</NavLink>
          <NavLink href={`/${lang}/states`} className={tab} active={here}><Icon name="pin" />{t.statesShort}</NavLink>
          <NavLink href={`/${lang}/saved`} className={tab} active={here}><Icon name="bookmark" />{t.savedShort}</NavLink>
          <MenuButton label={t.menu} showLabel className={tab} />
        </nav>
      </body>
    </html>
  );
}
