import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Stories } from "@/components/Stories";
import { countByAuthor, getArticles, getAuthor } from "@/lib/data";
import { toLang } from "@/lib/i18n";
import { alternates, both } from "@/lib/seo";

type Props = { params: Promise<{ lang: string; id: string }> };

async function load(params: Props["params"]) {
  const p = await params;
  const lang = toLang(p.lang);
  if (!/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(p.id)) notFound();
  const author = await getAuthor(p.id);
  if (!author) notFound();
  return { lang, id: p.id, author };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, id, author } = await load(params);
  return { title: author.name, description: lang === "hi" ? `${author.name} की लिखी खबरें, LIVE NK NEWS पर।` : `Stories by ${author.name} on LIVE NK NEWS.`, alternates: alternates(lang, both(`/author/${id}`)) };
}

export default async function AuthorPage({ params }: Props) {
  const { lang, id, author } = await load(params);
  const total = await countByAuthor(id);
  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-5 flex items-center gap-4 border-b-2 border-navy pb-4">
        {author.avatar
          ? <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reporter-avatars/${author.avatar}`} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
          : <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-navy text-2xl text-white">{author.name.charAt(0)}</span>}
        <div>
          <h1 className="text-2xl">{author.name}</h1>
          {author.designation && <p className="text-muted">{author.designation}</p>}
          <p className="mt-1 text-sm font-bold text-accent">{lang === "hi" ? "कुल खबरें" : "Total stories"}: {total}</p>
        </div>
      </header>
      <Stories items={await getArticles(lang, { authorId: id })} lang={lang} />
    </div>
  );
}
