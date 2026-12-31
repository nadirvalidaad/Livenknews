// Today's weather for Meerut from MET Norway (free, also for commercial use, CC BY 4.0).
// Terms: https://api.met.no/doc/TermsOfService - a person must accept them before this is switched on.
export const WEATHER_ON = false;

const URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=28.98&lon=77.71";
const AGENT = `LIVENKNEWS/1.0 ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}`;

export type Weather = { now: number; max: number; min: number; rain: number; fog: boolean };
type Step = { time: string; data: { instant: { details: { air_temperature: number } }; next_1_hours?: Next; next_6_hours?: Next } };
type Next = { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } };

const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Today's high, low and rain, from the forecast steps left in the day (India time). */
export function summarise(steps: Step[], at = new Date()): Weather | null {
  const today = steps.filter((s) => day(new Date(s.time)) === day(at));
  if (!today.length) return null;
  const temps = today.map((s) => s.data.instant.details.air_temperature);
  return {
    now: Math.round(temps[0]), max: Math.round(Math.max(...temps)), min: Math.round(Math.min(...temps)),
    rain: today.reduce((n, s) => n + ((s.data.next_1_hours ?? s.data.next_6_hours)?.details?.precipitation_amount ?? 0), 0),
    fog: today.some((s) => (s.data.next_1_hours ?? s.data.next_6_hours)?.summary?.symbol_code?.startsWith("fog")),
  };
}

// Kept for 30 minutes so the free service is not asked on every page view.
let kept: { at: number; value: Weather | null } | null = null;

export async function getWeather() {
  if (!WEATHER_ON) return null;
  if (kept && Date.now() - kept.at < 30 * 60000) return kept.value;
  try {
    const res = await fetch(URL, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(String(res.status));
    kept = { at: Date.now(), value: summarise((await res.json()).properties.timeseries) };
  } catch {
    // No weather is better than a wrong or a slow page.
    kept = { at: Date.now() - 25 * 60000, value: null };
  }
  return kept.value;
}
