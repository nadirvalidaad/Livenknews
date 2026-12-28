import type { Metadata } from "next";
import { StateList } from "@/components/MyState";
import { Notice, PageTitle } from "@/components/Stories";
import { getStates } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = toLang((await params).lang);
  return { title: text[lang].states, alternates: { canonical: `/${lang}/states` } };
}

export default async function States({ params }: Props) {
  const lang = toLang((await params).lang);
  const states = await getStates();
  return (
    <>
      <PageTitle note={text[lang].chooseState}>{text[lang].states}</PageTitle>
      {states.length ? <StateList lang={lang} states={states} /> : <Notice alert>{text[lang].error}</Notice>}
    </>
  );
}
