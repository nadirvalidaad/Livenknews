// स्टाफ़ पहचान पत्र (आगे + पीछे), browser canvas पर। मालिक की जानकारी मिलने पर नीचे भरें; खाली रहने पर कार्ड पर खाली जगह रहती है।
const CARD = { founder: "", office: "", contact: "" };
const W = 638, H = 1012, NAVY = "#0b1a33", RED = "#c41e2a", INK = "#111827", GREY = "#6b7280";

export type CardData = { name: string; roleHi: string; roleEn: string; code: string; host: string; qr: CanvasImageSource; logo: HTMLImageElement };

const font = (size: number, weight = 700) => `${weight} ${size}px "Noto Sans Devanagari", system-ui, sans-serif`;

function sheet(bg: string) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  return { canvas, ctx };
}

function line(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, weight = 700, max = W - 80) {
  ctx.fillStyle = color;
  do ctx.font = font(size--, weight);
  while (ctx.measureText(text).width > max && size > 14);
  ctx.fillText(text, x, y);
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function logo(ctx: CanvasRenderingContext2D, image: HTMLImageElement, y: number, height: number) {
  const width = (height * image.width) / image.height;
  ctx.drawImage(image, (W - width) / 2, y, width, height);
}

export function drawFront(d: CardData) {
  const { canvas, ctx } = sheet("#fff");
  logo(ctx, d.logo, 30, 150);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 200, W, 190);
  ctx.fillStyle = RED;
  ctx.fillRect(0, 390, W, 6);
  ctx.letterSpacing = "12px";
  line(ctx, "PRESS", W / 2 + 6, 262, 40, "#fff", 700);
  ctx.letterSpacing = "0px";
  // फ़ोटो अभी profile में नहीं है, इसलिए नाम के पहले अक्षर
  box(ctx, 209, 292, 220, 252, 22, "#fff");
  box(ctx, 217, 300, 204, 236, 16, "#eef0f4");
  const initials = (new Intl.Segmenter("hi").segment(d.name.trim())[Symbol.iterator]().next().value?.segment ?? "").toUpperCase();
  line(ctx, initials, W / 2, 448, 88, NAVY);
  line(ctx, d.name, W / 2, 625, 50, INK);
  ctx.letterSpacing = "3px";
  line(ctx, d.roleHi === d.roleEn ? d.roleHi.toUpperCase() : `${d.roleHi}  •  ${d.roleEn.toUpperCase()}`, W / 2, 672, 24, RED);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = "#e5e7eb";
  ctx.fillRect(60, 710, W - 120, 2);
  ctx.textAlign = "left";
  line(ctx, "ID NUMBER", 60, 765, 18, GREY, 400, 300);
  line(ctx, d.code, 60, 805, 32, NAVY, 700, 300);
  line(ctx, "पहचान जाँचने के लिए", 60, 865, 20, GREY, 400, 300);
  line(ctx, "QR scan करें", 60, 895, 20, GREY, 400, 300);
  ctx.drawImage(d.qr, 398, 736, 180, 180);
  ctx.textAlign = "center";
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 946, W, H - 946);
  line(ctx, d.host, W / 2, 988, 22, "#fff", 400);
  return canvas.toDataURL("image/png");
}

export function drawBack(d: CardData) {
  const { canvas, ctx } = sheet(NAVY);
  box(ctx, 40, 40, W - 80, 190, 20, "#fff");
  logo(ctx, d.logo, 60, 150);
  ctx.fillStyle = RED;
  ctx.fillRect(W / 2 - 40, 272, 80, 5);
  line(ctx, "नियम और शर्तें", W / 2, 330, 32, "#fff");
  ctx.textAlign = "left";
  ["यह कार्ड LIVE NK NEWS की संपत्ति है।", "सिर्फ़ इसी व्यक्ति के लिए मान्य है।", "गलत इस्तेमाल पर कार्ड रद्द होगा।", "काम छोड़ने पर कार्ड लौटाना होगा।", "यह सरकारी प्रेस मान्यता नहीं है।"].forEach((rule, i) => {
    box(ctx, 62, 385 + i * 62, 10, 10, 2, RED);
    line(ctx, rule, 94, 400 + i * 62, 25, "#e5e9f2", 400, W - 150);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff80";
  ctx.fillRect(W - 300, 775, 240, 2);
  if (CARD.founder) line(ctx, CARD.founder, W - 180, 810, 24, "#fff", 700, 240);
  line(ctx, "Founder · संस्थापक", W - 180, CARD.founder ? 842 : 810, 18, "#aab4c8", 400, 240);
  if (CARD.office) line(ctx, CARD.office, W / 2, 895, 20, "#fff", 400);
  if (CARD.contact) line(ctx, CARD.contact, W / 2, 928, 20, "#fff", 400);
  ctx.fillStyle = RED;
  ctx.fillRect(0, 946, W, H - 946);
  line(ctx, "मिलने पर कृपया कार्यालय को लौटाएँ", W / 2, 988, 22, "#fff");
  return canvas.toDataURL("image/png");
}
