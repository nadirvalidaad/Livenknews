import { pickAds, type Slot } from "@/lib/ads";
import { getAds } from "@/lib/data";
import { AdFrame } from "./AdFrame";

export async function AdSlot({ slot, lang, categoryId }: { slot: Slot; lang: string; categoryId?: string }) {
  const { ads } = await getAds();
  return pickAds(ads, slot, lang, categoryId).map((a) => <AdFrame key={a.id} code={a.code} device={a.device} label={lang === "hi" ? "विज्ञापन" : "Advertisement"} />);
}
