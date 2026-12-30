"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { drawBack, drawFront } from "@/lib/idcard";
import { supabase } from "@/lib/browser";
import { memberCode, publicTitle } from "@/lib/roles";

async function draw(userId: string, name: string, role: string | null, designation: string | null) {
  await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 40px "Noto Sans Devanagari"`, `${name} पहचान`))).catch(() => {});
  const logo = new Image();
  logo.src = "/logo.webp";
  await logo.decode();
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, `${location.origin}/hi/verify/${userId}`, { width: 360, margin: 0 });
  const hi = publicTitle("hi", designation, role) || "टीम सदस्य";
  const en = publicTitle("en", designation, role) || "Team";
  const data = { name, roleHi: hi, roleEn: en, code: memberCode(userId), host: location.host, qr, logo };
  return [drawFront(data), drawBack(data)];
}

export function IdCard({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    void (async () => {
      // The same public check the QR uses, so the card never says more than the check confirms.
      const { data, error } = await supabase().rpc("verify_member", { p_id: userId });
      const member = (data as { name: string | null; role_code: string | null; designation: string | null }[] | null)?.[0];
      if (error || !member) return setError("आपका ID कार्ड अभी नहीं बन सकता। Admin से role जाँचने को कहें।");
      if (!member.name) return setError("आपकी profile में नाम नहीं है। Admin से नाम जुड़वाएँ।");
      try {
        setImages(await draw(userId, member.name, member.role_code, member.designation));
      } catch {
        setError("कार्ड नहीं बन पाया। दोबारा कोशिश करें।");
      }
    })();
  }, [userId]);
  return (
    <div className="grid gap-3">
      <button type="button" onClick={onClose} className="btn justify-self-start">← Back</button>
      {error ? <p role="alert" className="text-accent">{error}</p> : !images.length ? <p>कार्ड बन रहा है…</p> : (
        <>
          {images.map((image, i) => (
            <div key={i} className="mx-auto grid w-full max-w-xs gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={i ? "ID card पीछे" : "ID card आगे"} className="w-full rounded-xl border border-line shadow-lg" />
              <a href={image} download={`LIVE-NK-NEWS-ID-${i ? "back" : "front"}.png`} className="btn-primary text-center">{i ? "पीछे" : "आगे"} वाला Download करें</a>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
