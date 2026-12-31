import type { Lang } from "@/lib/i18n";
import type { Weather } from "@/lib/weather";

/** One line of weather with a practical hint. */
export function WeatherStrip({ w, lang }: { w: Weather; lang: Lang }) {
  const hi = lang === "hi";
  const hint = w.rain >= 1 ? (hi ? "आज छाता साथ रखें" : "Carry an umbrella") : w.fog ? (hi ? "कोहरा है, गाड़ी धीरे चलाएँ" : "Fog: drive slowly")
    : w.max >= 40 ? (hi ? "तेज़ गर्मी, पानी पीते रहें" : "Very hot: drink water") : w.min <= 8 ? (hi ? "ठंड है, बच्चों-बुज़ुर्गों का ध्यान रखें" : "Cold: look after children and elders")
    : hi ? "मौसम सामान्य" : "No weather worry";
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded border border-line border-l-4 border-l-navy bg-white px-3 py-2.5">
      <p className="text-3xl font-bold tabular-nums">{w.now}°</p>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{hi ? "मेरठ का मौसम" : "Meerut weather"} · {w.max}° / {w.min}°</p>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer" className="self-end text-[10px] text-muted">MET Norway</a>
    </div>
  );
}
