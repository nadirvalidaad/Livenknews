import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Body } from "@/components/Body";
import { RichBody } from "@/components/RichBody";
import { Share } from "@/components/Share";
import { SectionTitle, Stories } from "@/components/Stories";
import { getArticle, getArticles, getAuthor, getCategories, getTranslation } from "@/lib/data";
import { featured, photoUrl } from "@/lib/media";
import { formatDate, text, toLang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const lang = toLang(p.lang);
  const slug = decodeURIComponent(p.slug);
  const a = await getArticle(lang, slug);
  if (!a) return {};
  const other = await getTranslation(a.story_id, lang);
  const url = `/${lang}/article/${a.slug}`;
  const languages: Record<string, string> = { [lang]: url };
  if (other) languages[lang === "hi" ? "en" : "hi"] = `/${lang === "hi" ? "en" : "hi"}/article/${other}`;
  const photo = featured(a.article_media);
  const title = a.seo_title || a.headline;
  const description = a.seo_description || a.summary || undefined;
  return { title, description, alternates: { canonical: url, languages }, openGraph: { ...(photo && { images: [photoUrl(photo.object_path)] }), type: "article", title, description, url, publishedTime: a.published_at, modifiedTime: a.updated_at } };
}

export default async function ArticlePage({ params }: Props) {
  const p = await params;
  const lang = toLang(p.lang);
  const t = text[lang];
  const a = await getArticle(lang, decodeURIComponent(p.slug));
  if (!a) notFound();
  const [author, found, categories] = await Promise.all([getAuthor(a.author_id), getArticles(lang, { categoryIds: [a.category_id], limit: 6 }), getCategories()]);
  const related = found?.filter((r) => r.id !== a.id) ?? [];
  const category = categories.find((c) => c.id === a.category_id);
  const photo = featured(a.article_media);
  const jsonLd = {
    ...(photo && { image: [photoUrl(photo.object_path)] }),
    "@context": "https://schema.org", "@type": "NewsArticle", headline: a.headline, inLanguage: lang,
    datePublished: a.published_at, dateModified: a.updated_at,
    ...(author && { author: { "@type": "Person", name: author.name } }),
    publisher: { "@type": "Organization", name: "LIVE NK NEWS" },
  };
  return (
    <article className="mx-auto max-w-2xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-3 text-sm text-muted">
        <Link href={`/${lang}`}>{t.home}</Link>
        {category && <> › <Link href={`/${lang}/category/${category.slug}`} className="text-accent">{lang === "hi" ? category.name_hi : category.name_en}</Link></>}
      </nav>
      <h1 className="text-3xl md:text-4xl">{a.headline}</h1>
      {a.summary && <p className="mt-3 text-lg text-muted">{a.summary}</p>}
      <div className="my-4 flex items-center gap-3 border-y border-line py-3 text-sm text-muted">
        {author && (author.avatar
          ? <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reporter-avatars/${author.avatar}`} alt="" className="h-11 w-11 rounded-full object-cover" />
          : <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-lg text-white">{author.name.charAt(0)}</span>)}
        <div>
          {author && <p className="font-semibold text-ink">{author.name}{author.designation && <span className="font-normal text-muted"> · {author.designation}</span>}</p>}
          <p>{t.published}: {formatDate(a.published_at, lang)}</p>
          <p>{t.updated}: {formatDate(a.updated_at, lang)}</p>
        </div>
      </div>
      <Share title={a.headline} url={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/${lang}/article/${encodeURIComponent(a.slug)}`} label={t.share} copied={t.copied} />
      {photo && <img src={photoUrl(photo.object_path)} alt={photo.alt_text ?? ""} className="mb-6 w-full" />}
      {a.content_json?.type === "doc" ? <RichBody doc={a.content_json} /> : <Body text={a.content_text ?? ""} />}
      {related.length > 0 && (
        <div className="mt-10">
          <SectionTitle>{t.related}</SectionTitle>
          <Stories items={related} lang={lang} />
        </div>
      )}
    </article>
  );
}
