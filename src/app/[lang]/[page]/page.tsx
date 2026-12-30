import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Body } from "@/components/Body";
import { PageTitle } from "@/components/Stories";
import { toLang } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { alternates, both } from "@/lib/seo";

type Props = { params: Promise<{ lang: string; page: string }> };

async function load(params: Props["params"]) {
  const p = await params;
  const lang = toLang(p.lang);
  if (!Object.hasOwn(pages, p.page)) notFound();
  return { lang, slug: p.page, ...pages[p.page][lang] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, title } = await load(params);
  return { title, description: `${title} | LIVE NK NEWS`, alternates: alternates(toLang((await params).lang), both(`/${slug}`)) };
}

export default async function PolicyPage({ params }: Props) {
  const { title, body } = await load(params);
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{title}</PageTitle>
      <div className="rounded border border-line bg-white p-4 leading-relaxed sm:p-6"><Body text={body} /></div>
    </div>
  );
}
