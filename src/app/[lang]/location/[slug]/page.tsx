import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle, Stories } from "@/components/Stories";
import { getArticles, getDistricts, getPlace } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";
import { alternates } from "@/lib/seo";

type Props = { params: Promise<{ lang: string; slug: string }> };

async function load(params: Props["params"]) {
  const p = await params;
  const lang = toLang(p.lang);
  const place = await getPlace(lang, decodeURIComponent(p.slug));
  if (!place) notFound();
  return { lang, place, name: lang === "hi" ? place.name_hi : place.name_en };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, place, name } = await load(params);
  return {
    title: name,
    description: lang === "hi" ? `${name} की ताज़ा खबरें, LIVE NK NEWS पर।` : `Latest news from ${name} on LIVE NK NEWS.`,
    alternates: alternates(lang, { hi: `/location/${encodeURIComponent(place.slug_hi)}`, en: `/location/${encodeURIComponent(place.slug_en)}` }),
  };
}

// A state also lists the stories of its districts.
export default async function LocationPage({ params }: Props) {
  const { lang, place, name } = await load(params);
  const districts = place.location_type === "district" ? [] : await getDistricts(place.id);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{name}</PageTitle>
      <a href={`/${lang}/notifications?l=${place.id}`} className="btn mb-3 !min-h-9 text-sm">🔔 {lang === "hi" ? "Follow करें" : "Follow"}</a>
      {districts.length > 0 && (
        <details className="mb-3 rounded border border-line bg-white">
          <summary className="min-h-11 px-4 py-2.5 font-semibold">{text[lang].districts} ({districts.length})</summary>
          <ul className="flex flex-wrap gap-2 border-t border-line p-3">
            {districts.map((d) => <li key={d.id}><Link href={`/${lang}/location/${lang === "hi" ? d.slug_hi : d.slug_en}`} className="block rounded-full border border-line px-3 py-1.5 text-sm">{lang === "hi" ? d.name_hi : d.name_en}</Link></li>)}
          </ul>
        </details>
      )}
      <Stories items={await getArticles(lang, { locationIds: [place.id, ...districts.map((d) => d.id)] })} lang={lang} />
    </div>
  );
}
