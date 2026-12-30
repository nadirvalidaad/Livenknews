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
    updated: "अपडेट", published: "प्रकाशित", newest: "नई पहले", oldest: "पुरानी पहले", tagline: "भारत, पूरी जानकारी के साथ।", home: "होम", menu: "मेन्यू", all: "सभी खबरें", more: "और भी", team: "हमारी टीम", statesShort: "राज्य", share: "शेयर करें", copied: "लिंक कॉपी हो गया", related: "संबंधित खबरें",
    close: "बंद करें", saved: "सेव की हुई खबरें", savedShort: "सेव", save: "सेव करें", isSaved: "सेव हो गई", remove: "हटाएँ", noSaved: "आपने अभी कोई खबर सेव नहीं की है। खबर खोलकर “सेव करें” दबाएँ।", sections: "सभी सेक्शन", latestShort: "ताज़ा", skip: "सीधे खबर पर जाएँ", read: "मिनट में पढ़ें", textSize: "अक्षर का आकार", smaller: "अक्षर छोटे करें", bigger: "अक्षर बड़े करें", myState: "मेरा राज्य", setState: "मेरा राज्य बनाएँ", chooseState: "★ दबाकर अपना राज्य चुनें। वह होम पर सबसे ऊपर दिखेगा।", notFound: "यह पेज नहीं मिला", goHome: "होम पर जाएँ", readFull: "पूरी खबर", results: "नतीजे", today: "आज", yesterday: "कल", earlier: "पहले की खबरें", otherEdition: "Read in English", retry: "दोबारा कोशिश करें", install: "ऐप लगाएँ", installTitle: "LIVE NK NEWS को फ़ोन में लगाएँ", ios1: "Safari में नीचे Share बटन दबाएँ", ios2: "“Add to Home Screen” चुनें", ios3: "ऊपर “Add” दबाएँ", menu1: "ब्राउज़र का ⋮ मेन्यू खोलें", menu2: "“Install app” या “Add to Home screen” चुनें", menu3: "“Install” दबाएँ", card: "फ़ोटो कार्ड", cardBusy: "बन रहा है…", cardFailed: "दोबारा दबाएँ", photoBy: "फ़ोटो", districts: "ज़िले", dark: "डार्क मोड" },
  en: { search: "Search", lead: "Top story", latest: "Latest news", breaking: "Breaking", states: "States and Union Territories",
    empty: "No stories have been published here yet.", error: "News could not be loaded right now. Please try again shortly.",
    updated: "Updated", published: "Published", newest: "Newest first", oldest: "Oldest first", tagline: "India, Informed.", home: "Home", menu: "Menu", all: "All stories", more: "More", team: "Our Team", statesShort: "States", share: "Share", copied: "Link copied", related: "Related stories",
    close: "Close", saved: "Saved stories", savedShort: "Saved", save: "Save", isSaved: "Saved", remove: "Remove", noSaved: "You have not saved any stories yet. Open a story and tap Save.", sections: "All sections", latestShort: "Latest", skip: "Skip to content", read: "min read", textSize: "Text size", smaller: "Smaller text", bigger: "Bigger text", myState: "My state", setState: "Set as my state", chooseState: "Tap ★ to pick your state. It will appear at the top of the home page.", notFound: "This page was not found", goHome: "Go to home", readFull: "Full story", results: "results", today: "Today", yesterday: "Yesterday", earlier: "Earlier", otherEdition: "हिन्दी में पढ़ें", retry: "Try again", install: "Install app", installTitle: "Add LIVE NK NEWS to your phone", ios1: "In Safari, tap the Share button", ios2: "Choose “Add to Home Screen”", ios3: "Tap “Add”", menu1: "Open the browser ⋮ menu", menu2: "Choose “Install app” or “Add to Home screen”", menu3: "Tap “Install”", card: "Photo card", cardBusy: "Making…", cardFailed: "Tap again", photoBy: "Photo", districts: "Districts", dark: "Dark mode" },
} satisfies Record<Lang, Record<string, string>>;

export const formatDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));

export const formatToday = (lang: Lang) =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());

/** "2 घंटे पहले" for fresh stories, the full date after a day. */
export function timeAgo(iso: string, lang: Lang) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes >= 24 * 60) return formatDate(iso, lang);
  const rtf = new Intl.RelativeTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { numeric: "auto" });
  return minutes < 60 ? rtf.format(-Math.max(minutes, 1), "minute") : rtf.format(-Math.floor(minutes / 60), "hour");
}
