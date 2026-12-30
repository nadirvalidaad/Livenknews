import { supabase } from "./browser";
import type { Seed } from "@/components/newsroom/Editor";

export type Source = { source: string; title: string; link: string };

async function token() {
  const { data } = await supabase().auth.getSession();
  return `Bearer ${data.session?.access_token}`;
}

/** Asks the assistant for a full story with SEO from the sources. Nothing is saved or published. */
export async function aiDraft(sources: Source[], language: "hi" | "en"): Promise<Seed> {
  const Authorization = await token();
  const query = sources.slice(0, 6).map((s) => `u=${encodeURIComponent(s.link)}`).join("&");
  const found = await fetch(`/radar?s=material&${query}`, { headers: { Authorization } });
  const material = (await found.json()) as { items?: { link: string; text: string }[]; error?: string };
  if (!found.ok) throw new Error(material.error ?? "Source नहीं पढ़े जा सके।");
  const text = sources.map((s) => `Source: ${s.source}\nHeadline: ${s.title}\n${material.items?.find((m) => m.link === s.link)?.text ?? ""}`).join("\n\n").slice(0, 11000);
  const res = await fetch("/ai", { method: "POST", headers: { "Content-Type": "application/json", Authorization }, body: JSON.stringify({ action: "run", task: "draft", language, text }) });
  const answer = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
  if (!res.ok || !answer?.text) throw new Error(answer?.error ?? "AI is not reachable.");

  const out = answer.text.replace(/\*\*/g, "");
  const line = (name: string) => out.match(new RegExp(`^\\W*${name}\\s*:\\s*(.+)$`, "im"))?.[1].trim() ?? "";
  const [story, missing] = (out.split(/^\W*BODY\s*:\s*/im)[1] ?? "").split("MISSING:");
  if (!story?.trim() || !line("HEADLINE")) throw new Error("AI का जवाब अधूरा आया। दोबारा कोशिश करें।");
  const credit = [...new Set(sources.map((s) => s.source))].join(", ");
  return {
    headline: line("HEADLINE"), summary: line("SUMMARY"), language,
    notes: `${story.trim()}\n\n${language === "hi" ? "स्रोत" : "Source"}: ${credit}`,
    seoTitle: line("SEO_TITLE").slice(0, 70), seoDescription: line("SEO_DESCRIPTION").slice(0, 170), keywords: line("KEYWORDS").slice(0, 200),
    sources, missing: missing?.trim(), ai: true,
  };
}
