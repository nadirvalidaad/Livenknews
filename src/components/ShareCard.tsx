"use client";
import { useState } from "react";
import { Icon } from "./Icons";

type Props = { path: string; title: string; category?: string; date: string; busyLabel: string; failed: string };

const W = 1080;
const H = 1350;
const font = (size: number, weight = 700) => `${weight} ${size}px "Noto Sans Devanagari", system-ui, sans-serif`;

function load(src: string) {
  return new Promise<HTMLImageElement | null>((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** A text-only card: our logo, the headline and the site address. Drawn on the phone; nothing is uploaded. */
async function draw({ title, category, date }: Props) {
  await Promise.all([document.fonts.load(font(60), title), document.fonts.load(font(34, 400), "पूरी खबर पढ़ें")]).catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0d1830";
  ctx.fillRect(0, 0, W, H);

  // White masthead with the logo in the middle.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, 300);
  const logo = await load("/logo.webp");
  if (logo) {
    const h = 220;
    const w = (h * logo.width) / logo.height;
    ctx.drawImage(logo, (W - w) / 2, 40, w, h);
  }
  ctx.fillStyle = "#c41e2a";
  ctx.fillRect(0, 300, W, 14);

  // Largest size at which the whole headline fits, then centred in the free space.
  const chip = category ? 108 : 0;
  const space = 1120 - 370 - chip;
  let size = 84;
  let lines: string[] = [];
  for (; size >= 40; size -= 4) {
    ctx.font = font(size);
    lines = wrap(ctx, title, W - 144);
    if (lines.length * size * 1.42 <= space) break;
  }
  let y = 370 + Math.max(0, (space - lines.length * size * 1.42) / 2);
  if (category) {
    ctx.font = font(34);
    ctx.fillStyle = "#c41e2a";
    ctx.fillRect(72, y, ctx.measureText(category).width + 44, 64);
    ctx.fillStyle = "#fff";
    ctx.fillText(category, 94, y + 45);
    y += chip;
  }
  ctx.font = font(size);
  ctx.fillStyle = "#fff";
  lines.forEach((line, i) => ctx.fillText(line, 72, y + size + i * size * 1.42));

  ctx.fillStyle = "#3a4a70";
  ctx.fillRect(72, 1170, W - 144, 2);
  ctx.font = font(34);
  ctx.fillStyle = "#fff";
  ctx.fillText(/[\u0900-\u097F]/.test(title) ? "पूरी खबर पढ़ें" : "Read the full story", 72, 1240);
  ctx.font = font(30, 400);
  ctx.fillStyle = "#b8c0d6";
  ctx.fillText(location.host, 72, 1292);
  ctx.textAlign = "right";
  ctx.fillText(date, W - 72, 1240);

  return new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), "image/jpeg", 0.92));
}

export function ShareCard(props: Props) {
  const [state, setState] = useState<"" | "busy" | "failed">("");
  async function share() {
    setState("busy");
    try {
      const blob = await draw(props);
      const file = new File([blob], "live-nk-news.jpg", { type: "image/jpeg" });
      try {
        if (!navigator.canShare?.({ files: [file] })) throw new Error("download instead");
        await navigator.share({ files: [file], title: props.title, text: `${props.title}\n${location.origin}${props.path}` });
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = file.name;
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
        }
      }
      setState("");
    } catch {
      setState("failed");
    }
  }
  return (
    <button type="button" onClick={share} disabled={state === "busy"} className="btn">
      <Icon name="download" className="h-4 w-4" />{state === "busy" ? props.busyLabel : state === "failed" ? props.failed : "News card"}
    </button>
  );
}
