"use client";
import { useState } from "react";
import { Icon } from "./Icons";
import { markPath } from "./Logo";

type Props = { title: string; category?: string; date: string; photo?: string; label: string; busyLabel: string; failed: string };

const W = 1080;
const H = 1350;
const font = (size: number, weight = 700) => `${weight} ${size}px "Noto Sans Devanagari", system-ui, sans-serif`;

function load(src: string) {
  return new Promise<HTMLImageElement | null>((done) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // Needed so the canvas can still be exported.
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

/** Draws a branded picture of the story on the reader's own phone; nothing is uploaded. */
async function draw({ title, category, date, photo }: Props) {
  await Promise.all([document.fonts.load(font(60), title), document.fonts.load('italic 800 60px "Barlow Condensed"')]).catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0d1830";
  ctx.fillRect(0, 0, W, H);

  const image = photo ? await load(photo) : null;
  const top = image ? 660 : 200;
  if (image) {
    const scale = Math.max(W / image.width, top / image.height);
    const sw = W / scale;
    const sh = top / scale;
    ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, W, top);
  }
  ctx.fillStyle = "#c41e2a";
  ctx.fillRect(0, top, W, 12);

  // Largest size at which the whole headline fits between the top block and the footer.
  const chip = category ? 74 : 0;
  const space = H - 150 - (top + 46) - 40 - chip;
  let size = 80;
  let lines: string[] = [];
  for (; size >= 40; size -= 4) {
    ctx.font = font(size);
    lines = wrap(ctx, title, W - 128);
    if (lines.length * size * 1.4 <= space) break;
  }
  // Without a photo the text is centred, so the card never looks half empty.
  let y = top + 46 + (image ? 0 : Math.max(0, (space - lines.length * size * 1.4) / 2));
  if (category) {
    ctx.font = font(34);
    ctx.fillRect(64, y, ctx.measureText(category).width + 44, 62);
    ctx.fillStyle = "#fff";
    ctx.fillText(category, 86, y + 44);
    y += chip;
  }
  ctx.font = font(size);
  ctx.fillStyle = "#fff";
  lines.forEach((line, i) => ctx.fillText(line, 64, y + size + i * size * 1.4));

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, H - 150, W, 150);
  ctx.save();
  ctx.translate(64, H - 115);
  ctx.scale(2, 2);
  ctx.fillStyle = "#c41e2a";
  ctx.fillRect(0, 0, 52, 40);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(markPath));
  ctx.restore();
  ctx.font = 'italic 800 58px "Barlow Condensed", sans-serif';
  ctx.fillStyle = "#c41e2a";
  ctx.fillText("LIVE", 192, H - 66);
  const live = ctx.measureText("LIVE ").width;
  ctx.fillStyle = "#0d1830";
  ctx.fillText("NK NEWS", 192 + live, H - 66);
  ctx.textAlign = "right";
  ctx.font = font(28, 400);
  ctx.fillStyle = "#5d6370";
  ctx.fillText(date, W - 64, H - 80);
  ctx.fillText(location.host, W - 64, H - 40);

  return new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), "image/jpeg", 0.9));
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
        await navigator.share({ files: [file], title: props.title, text: `${props.title}\n${location.href}` });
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
      <Icon name="download" className="h-4 w-4" />{state === "busy" ? props.busyLabel : state === "failed" ? props.failed : props.label}
    </button>
  );
}
