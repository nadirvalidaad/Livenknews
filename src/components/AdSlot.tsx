import { pickAds, type Slot } from "@/lib/ads";
import { getAds } from "@/lib/data";
import { AdView } from "./AdView";

export async function AdSlot({ slot, lang, categoryId }: { slot: Slot; lang: string; categoryId?: string }) {
  const { ads } = await getAds();
  return pickAds(ads, slot, lang, categoryId).map((a) => <AdView key={a.id} ad={a} lang={lang} />);
}
