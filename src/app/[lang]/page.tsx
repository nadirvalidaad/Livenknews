import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { MyStateBanner } from "@/components/MyState";
import { Meta, SectionTitle, Stories, Thumb } from "@/components/Stories";
import { getArticles, getCategories, getStates } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  return { alternates: { canonical: `/${lang}`, languages: { hi: "/hi", en: "/en" } } };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const [articles, states, categories] = await Promise.all([getArticles(lang, { limit: 60 }), getStates(), getCategories()]);
  const breaking = articles?.filter((a) => a.is_breaking).slice(0, 5) ?? [];
  const [lead, ...rest] = articles ?? [];
  const top = rest.slice(0, 2);
  const latest = rest.slice(2, 10);
  const sections = categories.filter((c) => !c.parent_id).map((c) => {
    const ids = new Set([c.id, ...categories.filter((s) => s.parent_id === c.id).map((s) => s.id)]);
    return { c, items: rest.filter((a) => ids.has(a.category_id)).slice(0, 4) };
  }).filter((s) => s.items.length);
  return (
    <>
      <h1 className="sr-only">LIVE NK NEWS</h1>
      {breaking.length > 0 && (
        <div className="-mx-4 -mt-5 mb-4 flex bg-navy text-white">
          <strong className="z-10 flex shrink-0 items-center gap-1.5 bg-accent px-3 py-2.5 text-sm uppercase">
            <span aria-hidden className="live-dot h-2 w-2 rounded-full bg-white" />{t.breaking}
          </strong>
          <div className="ticker-wrap min-w-0 flex-1 overflow-hidden">
            {/* The list is repeated once so the scroll loops without a gap. */}
            <div className="ticker flex w-max whitespace-nowrap py-2.5 text-sm font-semibold" style={{ "--ticker-time": `${breaking.length * 14}s` } as React.CSSProperties}>
              {[0, 1].map((copy) => (
                <div key={copy} aria-hidden={copy === 1} className="flex min-w-[100vw]">
                  {breaking.map((a) => <Link key={a.id} tabIndex={copy ? -1 : undefined} href={`/${lang}/article/${a.slug}`} className="px-5">{a.headline}</Link>)}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <MyStateBanner lang={lang} states={states} />
      <div className="grid gap-10 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <AdSlot slot="home_top" lang={lang} />
          {lead && (
            <Link href={`/${lang}/article/${lead.slug}`} className="group -mx-4 mb-4 block sm:mx-0">
              <Thumb a={lead} eager className="aspect-video w-full sm:rounded" />
              <div className="px-4 pt-3 sm:px-0">
                <h2 className="text-xl leading-snug group-hover:text-accent md:text-3xl">{lead.headline}</h2>
                {lead.summary && <p className="mt-2 line-clamp-2 text-sm text-muted md:text-base">{lead.summary}</p>}
                <Meta a={lead} lang={lang} categories={categories} />
              </div>
            </Link>
          )}
          <AdSlot slot="home_middle" lang={lang} />
          {top.length > 0 && (
            <div className="mb-8 grid grid-cols-2 gap-3 border-t border-line pt-4">
              {top.map((a) => (
                <Link key={a.id} href={`/${lang}/article/${a.slug}`} className="group">
                  <Thumb a={a} className="aspect-video w-full rounded" />
                  <h3 className="mt-2 line-clamp-3 text-[0.95rem] leading-snug group-hover:text-accent sm:text-xl">{a.headline}</h3>
                  <Meta a={a} lang={lang} />
                </Link>
              ))}
            </div>
          )}
          {/* Latest is skipped only when the stories above already show everything published. */}
          {(!articles?.length || latest.length > 0) && (
            <section>
              <SectionTitle href={`/${lang}/latest`} more={t.more}>{t.latest}</SectionTitle>
              <Stories items={articles && latest} lang={lang} categories={categories} />
            </section>
          )}
          {sections.map(({ c, items }) => (
            <section key={c.id} className="mt-8">
              <SectionTitle href={`/${lang}/category/${c.slug}`} more={t.more}>{lang === "hi" ? c.name_hi : c.name_en}</SectionTitle>
              <Stories items={items} lang={lang} />
            </section>
          ))}
          <section className="mt-8">
            <SectionTitle href={`/${lang}/sections`} more={t.more}>{t.sections}</SectionTitle>
            <ul className="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-3">
              {categories.filter((c) => !c.parent_id).map((c) => (
                <li key={c.id}>
                  <Link href={`/${lang}/category/${c.slug}`} className="flex h-full items-center justify-between rounded border border-l-4 border-line border-l-accent bg-white px-3 py-3 font-semibold hover:text-accent">
                    {lang === "hi" ? c.name_hi : c.name_en}<span aria-hidden className="text-muted">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside>
          <SectionTitle href={`/${lang}/states`} more={t.more}>{t.statesShort}</SectionTitle>
          <ul className="flex flex-wrap gap-2 pt-3">
            {states.map((s) => (
              <li key={s.id}>
                <Link className="block rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-accent" href={`/${lang}/location/${lang === "hi" ? s.slug_hi : s.slug_en}`}>{lang === "hi" ? s.name_hi : s.name_en}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
