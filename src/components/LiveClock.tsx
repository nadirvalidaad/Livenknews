"use client";
import { useEffect, useState } from "react";

// भारत का समय (IST), हर सेकंड; server पर खाली रहता है ताकि पुराना समय न दिखे
export function LiveClock({ lang }: { lang: "hi" | "en" }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const format = new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lang]);
  return <span className="block min-h-4 whitespace-nowrap font-semibold tabular-nums" suppressHydrationWarning>{time && `${time} IST`}</span>;
}
