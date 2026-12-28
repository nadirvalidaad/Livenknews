/* eslint-disable @next/next/no-img-element */
import { adImage, safeLink, type Ad } from "@/lib/ads";
import { AdFrame } from "./AdFrame";

export function AdView({ ad, lang }: { ad: Ad; lang: string }) {
  const label = lang === "hi" ? "विज्ञापन" : "Advertisement";
  if (!ad.image) return <AdFrame code={ad.code} device={ad.device} label={label} />;
  const link = safeLink(ad.link);
  const picture = <img src={adImage(ad.image)} alt={ad.name} loading="lazy" className="mx-auto max-h-[32rem] w-auto max-w-full rounded" />;
  return (
    <aside className={`my-5 text-center ${ad.device === "mobile" ? "md:hidden" : ad.device === "desktop" ? "hidden md:block" : ""}`}>
      <span className="text-[0.65rem] uppercase tracking-widest text-muted">{label}</span>
      {link ? <a href={link} target="_blank" rel="sponsored noopener noreferrer">{picture}</a> : picture}
    </aside>
  );
}
