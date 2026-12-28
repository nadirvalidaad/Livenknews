export const slots = {
  header: "सबसे ऊपर (हर page)",
  footer: "सबसे नीचे (हर page)",
  home_top: "Home: पहली खबर से पहले",
  home_middle: "Home: पहली खबर के बाद",
  article_top: "खबर: headline से पहले",
  article_inline: "खबर के अंदर (अपने-आप)",
  article_bottom: "खबर के बाद",
  page_script: "Popunder / Social Bar (पूरे page पर)",
} as const;
export type Slot = keyof typeof slots;

export type AdSettings = { enabled: boolean; inline_count: number; every: number };
export const defaultSettings: AdSettings = { enabled: true, inline_count: 3, every: 3 };

export type Ad = { id: string; slot: string; code: string; device: "all" | "mobile" | "desktop"; language: string | null; categoryId: string | null; name: string; image: string | null; link: string | null };

export const pickAds = (ads: Ad[], slot: Slot, lang: string, categoryId?: string) =>
  ads.filter((a) => a.slot === slot && (!a.language || a.language === lang) && (!a.categoryId || a.categoryId === categoryId));

export const adImage = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/article-media-public/${path}`;
/** Only web, phone and mail links; anything else is dropped. */
export const safeLink = (link: string | null) => (link && /^(https?:\/\/|tel:|mailto:)/i.test(link) ? link : null);
