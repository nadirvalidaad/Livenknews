import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionTitle, Stories } from "@/components/Stories";
import { getArticle, getArticles, getAuthorName, getTranslation } from "@/lib/data";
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
  const [author, related] = await Promise.all([getAuthorName(a.author_id), getArticles(lang, { categoryIds: [a.category_id], limit: 6 })]);
  const photo = featured(a.article_media);
  const jsonLd = {
    ...(photo && { image: [photoUrl(photo.object_path)] }),
    "@context": "https://schema.org", "@type": "NewsArticle", headline: a.headline, inLanguage: lang,
    datePublished: a.published_at, dateModified: a.updated_at,
    ...(author && { author: { "@type": "Person", name: author } }),
    publisher: { "@type": "Organization", name: "LIVE NK NEWS" },
  };
  return (
    <article className="mx-auto max-w-2xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="text-3xl md:text-4xl">{a.headline}</h1>
      {a.summary && <p className="mt-3 text-lg text-muted">{a.summary}</p>}
      <p className="my-4 border-y border-line py-2 text-sm text-muted">
        {author && <span className="font-semibold text-ink">{author} · </span>}
        {t.published}: {formatDate(a.published_at, lang)} · {t.updated}: {formatDate(a.updated_at, lang)}
      </p>
      {photo && <img src={photoUrl(photo.object_path)} alt={photo.alt_text ?? ""} className="mb-6 w-full" />}
      <div className="whitespace-pre-line text-lg leading-8">{a.content_text}</div>
      <div className="mt-10">
        <SectionTitle>{t.latest}</SectionTitle>
        <Stories items={related && related.filter((r) => r.id !== a.id)} lang={lang} />
      </div>
    </article>
  );
}
