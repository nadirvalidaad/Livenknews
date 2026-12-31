// Cards are drawn on the person's own phone; nothing is uploaded.
export const W = 1080;
export const H = 1350;
export const font = (size: number, weight = 700) => `${weight} ${size}px "Noto Sans Devanagari", system-ui, sans-serif`;

export function load(src: string) {
  return new Promise<HTMLImageElement | null>((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

export function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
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

/** Opens the phone's share sheet, or downloads where files cannot be shared. */
export async function shareImage(blob: Blob, name: string, title?: string, text?: string) {
  const file = new File([blob], name, { type: "image/jpeg" });
  try {
    if (!navigator.canShare?.({ files: [file] })) throw new Error("download instead");
    await navigator.share({ files: [file], title, text });
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }
}

export type Greeting = { kind: "shok" | "badhai"; title: string; name: string; message: string; from: string };

/** Condolence (dark, quiet) or congratulation (warm) card with our logo. */
export async function drawGreeting({ kind, title, name, message, from }: Greeting) {
  await Promise.all([document.fonts.load(font(60), title + name), document.fonts.load(font(40, 400), message)]).catch(() => {});
  const sad = kind === "shok";
  const paper = sad ? "#14161c" : "#fbf6ea";
  const ink = sad ? "#f4f4f2" : "#0d1830";
  const rule = sad ? "#8d909a" : "#c41e2a";
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = rule;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.lineWidth = 1;
  ctx.strokeRect(52, 52, W - 104, H - 104);
  ctx.textAlign = "center";

  let y = 0;
  let dry = true;
  const block = (value: string, size: number, weight: number, color: string, gap: number) => {
    if (!value.trim()) return;
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    for (const line of wrap(ctx, value.trim(), W - 220)) {
      y += size * 1.45;
      if (!dry) ctx.fillText(line, W / 2, y);
    }
    y += gap;
  };
  const content = () => {
    block(title, 76, 700, sad ? "#f4f4f2" : "#c41e2a", 40);
    ctx.fillStyle = rule;
    if (!dry) ctx.fillRect(W / 2 - 90, y, 180, 4);
    y += 50;
    block(name, 66, 700, ink, 40);
    block(message, 40, 400, ink, 50);
    if (from.trim()) {
      block("सौजन्य से", 28, 400, rule, 0);
      block(from, 40, 700, ink, 0);
    }
  };
  // Measured first, then drawn in the middle of the space above the logo.
  content();
  y = 90 + Math.max(0, (H - 300 - 90 - y) / 2);
  dry = false;
  content();

  // Logo on a white plate at the foot, so it reads on either colour.
  ctx.fillStyle = "#fff";
  ctx.fillRect(W / 2 - 200, H - 270, 400, 172);
  const logo = await load("/logo.webp");
  if (logo) {
    const h = 148;
    const w = (h * logo.width) / logo.height;
    ctx.drawImage(logo, (W - w) / 2, H - 258, w, h);
  }
  return new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), "image/jpeg", 0.92));
}
