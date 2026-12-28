import { notFound } from "next/navigation";

export const langs = ["hi", "en"] as const;
export type Lang = (typeof langs)[number];

export function toLang(value: string): Lang {
  if (value === "hi" || value === "en") return value;
  notFound();
}

export const text = {
  hi: { search: "खोजें", lead: "प्रमुख खबर", latest: "ताज़ा खबरें", breaking: "ब्रेकिंग", states: "राज्य और केंद्र शासित प्रदेश",
    empty: "यहाँ अभी कोई खबर प्रकाशित नहीं हुई है।", error: "खबरें अभी लोड नहीं हो पा रही हैं। कृपया थोड़ी देर बाद देखें।",
    updated: "अपडेट", published: "प्रकाशित", newest: "नई पहले", oldest: "पुरानी पहले", tagline: "भारत, पूरी जानकारी के साथ।", home: "होम", menu: "मेन्यू", all: "सभी खबरें", more: "और भी", statesShort: "राज्य", share: "शेयर करें", copied: "लिंक कॉपी हो गया", related: "संबंधित खबरें" },
  en: { search: "Search", lead: "Top story", latest: "Latest news", breaking: "Breaking", states: "States and Union Territories",
    empty: "No stories have been published here yet.", error: "News could not be loaded right now. Please try again shortly.",
    updated: "Updated", published: "Published", newest: "Newest first", oldest: "Oldest first", tagline: "India, Informed.", home: "Home", menu: "Menu", all: "All stories", more: "More", statesShort: "States", share: "Share", copied: "Link copied", related: "Related stories" },
} satisfies Record<Lang, Record<string, string>>;

export const formatDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));
