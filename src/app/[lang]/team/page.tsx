import type { Metadata } from "next";
import Link from "next/link";
import { Notice, PageTitle } from "@/components/Stories";
import { getTeam } from "@/lib/data";
import { text, toLang } from "@/lib/i18n";
import { publicTitle } from "@/lib/roles";
import { alternates, both } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = toLang((await params).lang);
  return { title: text[lang].team, description: lang === "hi" ? "LIVE NK NEWS के रिपोर्टर, संपादक और टीम।" : "Reporters, editors and staff of LIVE NK NEWS.", alternates: alternates(lang, both("/team")) };
}

export default async function TeamPage({ params }: Props) {
  const lang = toLang((await params).lang);
  const t = text[lang];
  const team = await getTeam();
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{t.team}</PageTitle>
      {!team ? <Notice alert>{t.error}</Notice> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {team.map((m) => (
            <li key={m.id}>
              <Link href={`/${lang}/author/${m.id}`} className="flex h-full items-center gap-3 rounded border border-line bg-white p-3">
                {m.avatar_path
                  ? <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reporter-avatars/${m.avatar_path}`} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
                  : <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-navy text-xl text-white">{m.name.charAt(0)}</span>}
                <span>
                  <span className="block font-semibold">{m.name}</span>
                  <span className="block text-sm text-accent">{publicTitle(lang, m.designation, m.role_code)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
