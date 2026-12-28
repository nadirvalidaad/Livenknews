import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean; start: () => void; abort: () => void; stop: () => void;
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

/** Voice typing using the browser's own speech service; no API key. */
export function useDictation(language: "hi" | "en", onText: (text: string) => void, onProblem: (message: string) => void) {
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);
  const insert = useRef(onText);
  insert.current = onText;

  function stop() {
    const current = active.current;
    active.current = null;
    current?.stop();
    setListening(false);
  }
  useEffect(() => () => {
    const current = active.current;
    active.current = null;
    current?.abort();
  }, []);

  function toggle() {
    if (active.current) return stop();
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Speech) return onProblem("इस ब्राउज़र में बोलकर लिखना नहीं चलता। Chrome आज़माएँ।");
    const r = new Speech();
    r.lang = language === "en" ? "en-IN" : "hi-IN";
    // One phrase at a time, restarted below: continuous mode repeats words on Android.
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => insert.current(`${e.results[e.results.length - 1][0].transcript.trim()} `);
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      onProblem(e.error === "not-allowed" ? "Mic की अनुमति दें।" : "आवाज़ सुनने में दिक्कत हुई।");
      active.current = null;
      setListening(false);
    };
    r.onend = () => {
      if (active.current !== r) return;
      try { r.start(); } catch { stop(); }
    };
    active.current = r;
    r.start();
    setListening(true);
    onProblem("");
  }
  return { listening, toggle, stop };
}
