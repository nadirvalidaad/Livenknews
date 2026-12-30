import type { Metadata } from "next";
import { NotificationSettings } from "@/components/NotificationSettings";
import { getCategories, getDistricts, getStates } from "@/lib/data";
import { toLang } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: toLang((await params).lang) === "hi" ? "Notification सेटिंग" : "Notification settings", robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang);
  const [categories, states] = await Promise.all([getCategories(), getStates()]);
  const up = states.find((s) => s.name_en === "Uttar Pradesh");
  const districts = up ? await getDistricts(up.id) : [];
  const pick = (x: { id: string; name_hi: string; name_en: string }) => ({ id: x.id, name_hi: x.name_hi, name_en: x.name_en });
  return <NotificationSettings lang={lang} categories={categories.map(pick)} places={[...districts, ...states].map(pick)} />;
}
