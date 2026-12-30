import type { Metadata } from "next";
import Link from "next/link";
import { Notice, PageTitle, Thumb } from "@/components/Stories";
import { getArticles } from "@/lib/data";
import { text, toLang, type Lang } from "@/lib/i18n";
import { alternates, both, descriptions } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = toLang((await params).lang);
  return { title: text[lang].latest, description: descriptions[lang], alternates: alternates(lang, both("/latest")) };
}

const ist = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const time = (iso: string, lang: Lang) => new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** A timeline of the day, newest first. */
export default async function Latest({ params }: Props) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const items = await getArticles(lang, { limit: 50 });
  const today = ist(new Date());
  const yesterday = ist(new Date(Date.now() - 86_400_000));
  const groups = new Map<string, NonNullable<typeof items>>();
  for (const a of items ?? []) {
    const day = ist(new Date(a.published_at));
    const label = day === today ? t.today : day === yesterday ? t.yesterday : t.earlier;
    groups.set(label, [...(groups.get(label) ?? []), a]);
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{t.latest}</PageTitle>
      {!items ? <Notice alert>{t.error}</Notice> : !items.length ? <Notice>{t.empty}</Notice> : [...groups].map(([label, list]) => (
        <section key={label} className="mb-6">
          <h2 className="mb-3 inline-block rounded-sm bg-navy px-3 py-1 text-sm text-white">{label}</h2>
          <ol className="ml-1.5 border-l-2 border-line">
            {list.map((a) => (
              <li key={a.id} className="relative pb-5 pl-4">
                <span aria-hidden className="absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-paper bg-accent" />
                <Link href={`/${lang}/article/${a.slug}`} className="group flex gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-accent">{label === t.earlier ? new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(a.published_at)) + " · " : ""}{time(a.published_at, lang)}</p>
                    <h3 className="mt-0.5 leading-snug group-hover:text-accent">{a.headline}</h3>
                  </div>
                  <Thumb a={a} className="h-16 w-20 shrink-0 rounded" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
