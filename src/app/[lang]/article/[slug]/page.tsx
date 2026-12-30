import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Body } from "@/components/Body";
import { RichBody } from "@/components/RichBody";
import { Share } from "@/components/Share";
import { AdView } from "@/components/AdView";
import { AdSlot } from "@/components/AdSlot";
import { pickAds } from "@/lib/ads";
import { getAds, getPlaceName, type Article } from "@/lib/data";
import { shortPath } from "@/lib/share";
import { ShareCard } from "@/components/ShareCard";
import { SaveButton } from "@/components/Saved";
import { Progress, TextSize } from "@/components/Reading";
import { SectionTitle, Stories } from "@/components/Stories";
import { getArticle, getArticles, getAuthor, getCategories, getTranslation } from "@/lib/data";
import { featured, photoUrl } from "@/lib/media";
import { formatDate, text, toLang, type Lang } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

/** The story's own keywords plus section, place, reporter and brand, without repeats. */
async function tagsFor(a: Article, lang: Lang) {
  const [author, categories, place] = await Promise.all([getAuthor(a.author_id), getCategories(), getPlaceName(lang, a.location_id)]);
  const category = categories.find((c) => c.id === a.category_id);
  const section = category && (lang === "hi" ? category.name_hi : category.name_en);
  const tags = [...new Set([...(a.seo_keywords ?? []), section, place, author?.name, "LIVE NK NEWS", "NK News"].filter((t): t is string => Boolean(t)))];
  return { tags, section, author: author?.name };
}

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
  const { tags, section, author } = await tagsFor(a, lang);
  return { title, description, keywords: tags, authors: author ? [{ name: author, url: `/${lang}/author/${a.author_id}` }] : undefined, alternates: { canonical: url, languages: { ...languages, "x-default": languages.hi ?? url } }, openGraph: { siteName: "LIVE NK NEWS", locale: lang === "hi" ? "hi_IN" : "en_IN", ...(other && { alternateLocale: lang === "hi" ? "en_IN" : "hi_IN" }), images: [photo ? photoUrl(photo.object_path) : "/og.png"], type: "article", title, description, url, tags, section, publishedTime: a.published_at, modifiedTime: a.updated_at }, twitter: { card: "summary_large_image" } };
}

export default async function ArticlePage({ params }: Props) {
  const p = await params;
  const lang = toLang(p.lang);
  const t = text[lang];
  const a = await getArticle(lang, decodeURIComponent(p.slug));
  if (!a) notFound();
  const [author, found, categories] = await Promise.all([getAuthor(a.author_id), getArticles(lang, { categoryIds: [a.category_id], limit: 6 }), getCategories()]);
  const other = await getTranslation(a.story_id, lang);
  const otherLang = lang === "hi" ? "en" : "hi";
  const words = (a.content_text ?? "").split(/\s+/).filter(Boolean).length;
  const related = found?.filter((r) => r.id !== a.id) ?? [];
  const category = categories.find((c) => c.id === a.category_id);
  const photo = featured(a.article_media);
  const { ads, settings } = await getAds();
  const inline = pickAds(ads, "article_inline", lang, a.category_id);
  // One pasted code can fill several positions; several codes take turns.
  const inlineAds = inline.length ? Array.from({ length: settings.inline_count }, (_, i) => {
    return <AdView key={i} ad={inline[i % inline.length]} lang={lang} />;
  }) : [];
  const { tags, section } = await tagsFor(a, lang);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const jsonLd = {
    ...(photo && { image: [photoUrl(photo.object_path)] }),
    "@context": "https://schema.org", "@type": "NewsArticle", headline: a.headline, inLanguage: lang,
    datePublished: a.published_at, dateModified: a.updated_at,
    ...(author && { author: { "@type": "Person", name: author.name, url: `${site}/${lang}/author/${a.author_id}`, ...(author.designation && { jobTitle: author.designation }) } }),
    publisher: { "@type": "NewsMediaOrganization", "@id": `${site}/#publisher`, url: site, name: "LIVE NK NEWS", alternateName: "NK News", logo: { "@type": "ImageObject", url: `${site}/icon-512.png` } },
    description: a.seo_description || a.summary || undefined, keywords: tags.join(", "), articleSection: section,
    isAccessibleForFree: true,
    mainEntityOfPage: `${site}/${lang}/article/${a.slug}`,
  };
  const crumbs = [[t.home, `/${lang}`], ...(category ? [[section!, `/${lang}/category/${category.slug}`]] : []), [a.headline, `/${lang}/article/${a.slug}`]];
  const breadcrumb = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${site}${path}` })) };
  return (
    <article id="story" className="mx-auto max-w-2xl">
      <Progress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
      <nav className="mb-3 flex items-center gap-1 text-sm text-muted">
        <Link href={`/${lang}`}>{t.home}</Link>
        {category && <><span aria-hidden>›</span><Link href={`/${lang}/category/${category.slug}`} className="font-bold text-accent">{lang === "hi" ? category.name_hi : category.name_en}</Link></>}
      </nav>
      <AdSlot slot="article_top" lang={lang} categoryId={a.category_id} />
      <h1 className="text-[1.75rem] leading-tight md:text-4xl">{a.headline}</h1>
      {a.summary && <p className="mt-3 border-l-4 border-accent pl-3 text-lg text-muted">{a.summary}</p>}
      <div className="mt-4 flex items-center gap-3 border-y border-line py-3 text-sm text-muted">
        {author && (author.avatar
          ? <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/reporter-avatars/${author.avatar}`} alt="" className="h-11 w-11 rounded-full object-cover" />
          : <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-lg text-white">{author.name.charAt(0)}</span>)}
        <div>
          {author && <p className="font-semibold text-ink"><Link href={`/${lang}/author/${a.author_id}`}>{author.name}</Link>{author.designation && <span className="font-normal text-muted"> · {author.designation}</span>}</p>}
          <p>{t.published}: {formatDate(a.published_at, lang)}</p>
          {a.updated_at.slice(0, 16) !== a.published_at.slice(0, 16) && <p>{t.updated}: {formatDate(a.updated_at, lang)}</p>}
          {words > 0 && <p>{Math.max(1, Math.round(words / 200))} {t.read}</p>}
        </div>
      </div>
      <div className="my-4 flex flex-wrap items-center gap-2">
        <ShareCard path={shortPath(a.id)} title={a.headline} category={category && (lang === "hi" ? category.name_hi : category.name_en)} date={formatDate(a.published_at, lang)} photo={photo ? photoUrl(photo.object_path) : undefined} label={t.share} busyLabel={t.cardBusy} failed={t.cardFailed} />
        <Share title={a.headline} url={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}${shortPath(a.id)}`} label={lang === "hi" ? "लिंक" : "Link"} copied={t.copied} />
        <SaveButton slug={a.slug} title={a.headline} lang={lang} />
        <TextSize lang={lang} />
      </div>
      {other && <Link href={`/${otherLang}/article/${other}`} lang={otherLang} className="mb-4 inline-block font-semibold text-accent underline">{t.otherEdition}</Link>}
      {photo && (
        <figure className="-mx-4 mb-6 sm:mx-0">
          <img src={photoUrl(photo.object_path)} alt={photo.alt_text ?? ""} fetchPriority="high" className="w-full sm:rounded" />
          {(photo.caption || photo.credit_line) && (
            <figcaption className="mt-1.5 px-4 text-sm text-muted sm:px-0">
              {photo.caption}
              {photo.credit_line && <span className="text-xs"> {photo.caption ? "· " : ""}{t.photoBy}: {photo.credit_line}</span>}
            </figcaption>
          )}
        </figure>
      )}
      {a.content_json?.type === "doc" ? <RichBody doc={a.content_json} ads={inlineAds} every={settings.every} /> : <Body text={a.content_text ?? ""} />}
      <AdSlot slot="article_bottom" lang={lang} categoryId={a.category_id} />
      <ul aria-label="Tags" className="mt-6 flex flex-wrap gap-2 text-xs">
        {tags.map((tag) => <li key={tag} className="rounded-full border border-line px-3 py-1 text-muted">#{tag}</li>)}
      </ul>
      {related.length > 0 && (
        <div className="mt-10">
          <SectionTitle>{t.related}</SectionTitle>
          <Stories items={related} lang={lang} />
        </div>
      )}
    </article>
  );
}
