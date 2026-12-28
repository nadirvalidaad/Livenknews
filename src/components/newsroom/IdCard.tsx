"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { markPath } from "@/components/Logo";
import { supabase } from "@/lib/browser";
import { memberCode, roleNames } from "@/lib/roles";

const font = (size: number, weight = 700) => `${weight} ${size}px "Noto Sans Devanagari", system-ui, sans-serif`;

async function draw(userId: string, name: string, role: string) {
  await Promise.all([document.fonts.load(font(48), name), document.fonts.load('italic 800 60px "Barlow Condensed"')]).catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = 1012;
  canvas.height = 638;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1012, 638);
  ctx.fillStyle = "#0d1830";
  ctx.fillRect(0, 0, 1012, 170);
  ctx.fillStyle = "#c41e2a";
  ctx.fillRect(0, 170, 1012, 10);

  ctx.save();
  ctx.translate(48, 45);
  ctx.scale(2, 2);
  ctx.fillRect(0, 0, 52, 40);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(markPath));
  ctx.restore();
  ctx.fillStyle = "#fff";
  ctx.font = 'italic 800 76px "Barlow Condensed", sans-serif';
  ctx.fillText("LIVE NK NEWS", 180, 112);

  ctx.fillStyle = "#c41e2a";
  ctx.font = font(30);
  ctx.fillText("पहचान पत्र · ID CARD", 48, 260);
  ctx.fillStyle = "#14161a";
  let size = 56;
  do ctx.font = font(size--);
  while (ctx.measureText(name).width > 600 && size > 24);
  ctx.fillText(name, 48, 350);
  ctx.font = font(34, 400);
  ctx.fillStyle = "#5d6370";
  const title = roleNames[role];
  ctx.fillText(title ? `${title.hi} · ${title.en}` : role, 48, 410);
  ctx.fillStyle = "#0d1830";
  ctx.font = font(36);
  ctx.fillText(memberCode(userId), 48, 490);

  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, `${location.origin}/hi/verify/${userId}`, { width: 280, margin: 0 });
  ctx.drawImage(qr, 684, 230, 280, 280);
  ctx.font = font(22, 400);
  ctx.fillStyle = "#5d6370";
  ctx.textAlign = "center";
  ctx.fillText("जाँच के लिए QR scan करें", 824, 550);
  ctx.textAlign = "left";
  ctx.fillText(`${location.host} · यह सरकारी प्रेस मान्यता नहीं है`, 48, 600);
  return canvas.toDataURL("image/png");
}

export function IdCard({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void (async () => {
      // The same public check the QR uses, so the card never says more than the check confirms.
      const { data, error } = await supabase().rpc("verify_member", { p_id: userId });
      const member = (data as { name: string | null; role_code: string }[] | null)?.[0];
      if (error || !member) return setError("आपका ID कार्ड अभी नहीं बन सकता। Admin से role जाँचने को कहें।");
      if (!member.name) return setError("आपकी profile में नाम नहीं है। Admin से नाम जुड़वाएँ।");
      try {
        setImage(await draw(userId, member.name, member.role_code));
      } catch {
        setError("कार्ड नहीं बन पाया। दोबारा कोशिश करें।");
      }
    })();
  }, [userId]);
  return (
    <div className="grid gap-3">
      <button type="button" onClick={onClose} className="btn justify-self-start">← Back</button>
      {error ? <p role="alert" className="text-accent">{error}</p> : !image ? <p>कार्ड बन रहा है…</p> : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="Your ID card" className="w-full rounded border border-line shadow" />
          <a href={image} download="LIVE-NK-NEWS-ID.png" className="btn-primary">Download करें</a>
        </>
      )}
    </div>
  );
}
