export const slots = {
  header: "सबसे ऊपर (हर page)",
  footer: "सबसे नीचे (हर page)",
  home_top: "Home: पहली खबर से पहले",
  home_middle: "Home: पहली खबर के बाद",
  article_top: "खबर: headline से पहले",
  article_inline: "खबर के अंदर (अपने-आप)",
  article_bottom: "खबर के बाद",
} as const;
export type Slot = keyof typeof slots;

export type AdSettings = { enabled: boolean; inline_count: number; every: number };
export const defaultSettings: AdSettings = { enabled: true, inline_count: 3, every: 3 };

export type Ad = { id: string; slot: string; code: string; device: "all" | "mobile" | "desktop"; language: string | null; categoryId: string | null };

export const pickAds = (ads: Ad[], slot: Slot, lang: string, categoryId?: string) =>
  ads.filter((a) => a.slot === slot && (!a.language || a.language === lang) && (!a.categoryId || a.categoryId === categoryId));
