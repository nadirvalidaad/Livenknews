import Link from "next/link";
import { SectionTitle, Stories } from "@/components/Stories";
import { getArticles, getStates } from "@/lib/data";
import { featured, photoUrl } from "@/lib/media";
import { text, toLang } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  return { alternates: { canonical: `/${lang}`, languages: { hi: "/hi", en: "/en" } } };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const [articles, states] = await Promise.all([getArticles(lang), getStates()]);
  const breaking = articles?.find((a) => a.is_breaking);
  const [lead, ...rest] = articles ?? [];
  const leadPhoto = featured(lead?.article_media);
  return (
    <>
      <h1 className="sr-only">LIVE NK NEWS</h1>
      {breaking && (
        <Link href={`/${lang}/article/${breaking.slug}`} className="mb-6 flex gap-3 border-y border-accent py-2">
          <strong className="text-accent">{t.breaking}</strong><span>{breaking.headline}</span>
        </Link>
      )}
      <div className="grid gap-10 lg:grid-cols-3">
        <section className="lg:col-span-2">
          {lead && (
            <Link href={`/${lang}/article/${lead.slug}`} className="mb-8 block">
              {leadPhoto && <img src={photoUrl(leadPhoto.object_path)} alt={leadPhoto.alt_text ?? ""} className="mb-3 aspect-video w-full object-cover" />}
              <p className="text-sm font-semibold text-accent">{t.lead}</p>
              <h2 className="mt-1 text-3xl md:text-5xl">{lead.headline}</h2>
              {lead.summary && <p className="mt-3 text-lg text-muted">{lead.summary}</p>}
            </Link>
          )}
          <SectionTitle>{t.latest}</SectionTitle>
          <Stories items={articles && (lead ? rest : [])} lang={lang} />
        </section>
        <aside>
          <SectionTitle>{t.states}</SectionTitle>
          <ul className="grid grid-cols-2 gap-x-4 text-sm">
            {states.map((s) => (
              <li key={s.id}>
                <Link className="block py-1 hover:text-accent" href={`/${lang}/location/${lang === "hi" ? s.slug_hi : s.slug_en}`}>{lang === "hi" ? s.name_hi : s.name_en}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
