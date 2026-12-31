import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { LoadMore } from "@/components/LoadMore";
import { MyStateBanner } from "@/components/MyState";
import { Meta, SectionTitle, Stories, Thumb } from "@/components/Stories";
import { getArticles, getCategories, getParents, getStates } from "@/lib/data";
import { WeatherStrip } from "@/components/WeatherStrip";
import { getWeather } from "@/lib/weather";
import { text, toLang } from "@/lib/i18n";
import { alternates, both, descriptions } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  return { description: descriptions[lang], alternates: alternates(lang, both("")) };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const [articles, states, categories, weather] = await Promise.all([getArticles(lang, { limit: 100 }), getStates(), getCategories(), getWeather()]);
  const breaking = articles?.filter((a) => a.is_breaking).slice(0, 5) ?? [];
  const [lead, ...rest] = articles ?? [];
  const top = rest.slice(0, 2);
  const latest = rest.slice(2, 14);
  const sections = categories.filter((c) => !c.parent_id).map((c) => {
    const ids = new Set([c.id, ...categories.filter((s) => s.parent_id === c.id).map((s) => s.id)]);
    return { c, items: rest.filter((a) => ids.has(a.category_id)).slice(0, 4) };
  }).filter((s) => s.items.length);
  // Only places with stories appear, the one with the newest story first.
  const known = new Set(states.map((s) => s.id));
  const parents = await getParents([...new Set(rest.map((a) => a.location_id).filter((id) => id && !known.has(id)))]);
  const byState = new Map<string, typeof rest>();
  for (const a of rest) {
    const id = parents.get(a.location_id) ?? a.location_id;
    if (known.has(id)) byState.set(id, [...(byState.get(id) ?? []), a]);
  }
  const used = 3 + latest.length;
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
      {weather && <WeatherStrip w={weather} lang={lang} />}
      <MyStateBanner lang={lang} states={states} />
      <div className="mx-auto max-w-3xl">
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
          {[...byState].map(([id, items]) => {
            const s = states.find((x) => x.id === id)!;
            return (
              <section key={id} className="mt-8">
                <SectionTitle href={`/${lang}/location/${lang === "hi" ? s.slug_hi : s.slug_en}`} more={t.more}>{lang === "hi" ? s.name_hi : s.name_en}</SectionTitle>
                <Stories items={items.slice(0, 4)} lang={lang} />
              </section>
            );
          })}
          {([
            { title: t.sections, href: "sections", list: categories.filter((c) => !c.parent_id)
              .sort((a, b) => Number(sections.some((s) => s.c.id === b.id)) - Number(sections.some((s) => s.c.id === a.id)))
              .map((c) => ({ id: c.id, href: `category/${c.slug}`, name: lang === "hi" ? c.name_hi : c.name_en })) },
            { title: t.statesShort, href: "states", list: [...states].sort((a, b) => Number(byState.has(b.id)) - Number(byState.has(a.id)))
              .map((s) => ({ id: s.id, href: `location/${lang === "hi" ? s.slug_hi : s.slug_en}`, name: lang === "hi" ? s.name_hi : s.name_en })) },
          ]).map((group) => (
            <section key={group.href} className="mt-8">
              <SectionTitle href={`/${lang}/${group.href}`} more={t.more}>{group.title}</SectionTitle>
              <ul className="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-3">
                {group.list.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <Link href={`/${lang}/${item.href}`} className="flex h-full items-center justify-between rounded border border-l-4 border-line border-l-accent bg-white px-3 py-3 font-semibold hover:text-accent">
                      {item.name}<span aria-hidden className="text-muted">›</span>
                    </Link>
                  </li>
                ))}
                <li><Link href={`/${lang}/${group.href}`} className="flex h-full items-center justify-center rounded bg-navy px-3 py-3 font-semibold text-white">{lang === "hi" ? "सभी देखें" : "See all"} ›</Link></li>
              </ul>
            </section>
          ))}
          {(articles?.length ?? 0) > used && (
            <section className="mt-8">
              <SectionTitle>{lang === "hi" ? "और खबरें" : "More stories"}</SectionTitle>
              <LoadMore key={lang} lang={lang} start={used} categories={categories} />
            </section>
          )}
      </div>
    </>
  );
}
