import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTitle, Stories } from "@/components/Stories";
import { getArticles, getPlace } from "@/lib/data";
import { toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

async function load(params: Props["params"]) {
  const p = await params;
  const lang = toLang(p.lang);
  const place = await getPlace(lang, decodeURIComponent(p.slug));
  if (!place) notFound();
  return { lang, place, name: lang === "hi" ? place.name_hi : place.name_en };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await load(params);
  return { title: name };
}

// Note: lists stories tagged directly to this place; district roll-up into states is pending.
export default async function LocationPage({ params }: Props) {
  const { lang, place, name } = await load(params);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{name}</PageTitle>
      <Stories items={await getArticles(lang, { locationId: place.id })} lang={lang} />
    </div>
  );
}
