import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { Notice, PageTitle } from "@/components/Stories";
import { getCategories } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = toLang((await params).lang);
  return { title: text[lang].sections, alternates: { canonical: `/${lang}/sections` } };
}

export default async function Sections({ params }: Props) {
  const lang = toLang((await params).lang);
  const all = await getCategories();
  return (
    <>
      <PageTitle>{text[lang].sections}</PageTitle>
      {!all.length && <Notice alert>{text[lang].error}</Notice>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {all.filter((c) => !c.parent_id).map((c) => (
          <li key={c.id} className="rounded border border-line bg-white p-4">
            <Link href={`/${lang}/category/${c.slug}`} className="flex items-center justify-between font-head text-lg font-bold">
              {lang === "hi" ? c.name_hi : c.name_en}<Icon name="chevron" className="h-4 w-4 text-accent" />
            </Link>
            <ul className="mt-1 flex flex-wrap gap-x-4">
              {all.filter((s) => s.parent_id === c.id).map((s) => <li key={s.id}><Link href={`/${lang}/category/${s.slug}`} className="block py-1 text-sm text-muted">{lang === "hi" ? s.name_hi : s.name_en}</Link></li>)}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
