// Plain checks on what the reporter has typed. No search volume or ranking guesses.
export type SeoInput = { headline: string; summary: string; text: string; seoTitle: string; seoDescription: string; keywords: string; hasPhoto: boolean; caption: string };
export type Check = { ok: boolean; label: string; fix: string };

const clean = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

export function seoChecks(v: SeoInput): Check[] {
  const key = clean(v.keywords.split(",")[0] ?? "");
  const has = (s: string) => Boolean(key) && clean(s).includes(key);
  const title = (v.seoTitle || v.headline).trim();
  const description = (v.seoDescription || v.summary).trim();
  const words = v.text.split(/\s+/).filter(Boolean).length;
  const uses = key ? clean(v.text).split(key).length - 1 : 0;
  const share = words ? (uses * key.split(" ").length) / words : 0;
  return [
    { ok: Boolean(key), label: "मुख्य keyword", fix: "Keywords में सबसे पहले वह शब्द लिखें जिसे लोग Google पर खोजेंगे।" },
    { ok: title.length >= 30 && title.length <= 65, label: `Title की लंबाई (${title.length})`, fix: "30 से 65 अक्षर रखें।" },
    { ok: has(title), label: "Title में keyword", fix: "मुख्य keyword को title में सहज तरीके से लाएँ।" },
    { ok: description.length >= 70 && description.length <= 165, label: `Description (${description.length})`, fix: "70 से 165 अक्षर में खबर का सार लिखें।" },
    { ok: has(v.text.slice(0, 400)), label: "शुरुआत में keyword", fix: "पहले पैराग्राफ में मुख्य बात और keyword लिखें।" },
    { ok: words >= 150, label: `खबर की लंबाई (${words} शब्द)`, fix: "कम से कम 150 शब्द। सिर्फ़ पक्की जानकारी जोड़ें, भराव नहीं।" },
    { ok: share <= 0.04, label: "Keyword बहुत बार तो नहीं", fix: "वही शब्द बार-बार न दोहराएँ।" },
    { ok: v.hasPhoto, label: "Main photo", fix: "खबर की असली photo लगाएँ।" },
    { ok: v.hasPhoto && Boolean(v.caption.trim()), label: "Photo caption", fix: "Photo में क्या है, एक लाइन लिखें।" },
  ];
}
