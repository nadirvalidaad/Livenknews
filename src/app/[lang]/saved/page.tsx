import type { Metadata } from "next";
import { SavedList } from "@/components/Saved";
import { PageTitle } from "@/components/Stories";
import { text, toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: text[toLang((await params).lang)].saved, robots: { index: false, follow: true } };
}

export default async function Saved({ params }: Props) {
  const lang = toLang((await params).lang);
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{text[lang].saved}</PageTitle>
      <SavedList lang={lang} />
    </div>
  );
}
