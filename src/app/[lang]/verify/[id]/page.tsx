import type { Metadata } from "next";
import { Mark } from "@/components/Logo";
import { verifyMember } from "@/lib/data";
import { toLang } from "@/lib/i18n";
import { memberCode, publicTitle } from "@/lib/roles";

type Props = { params: Promise<{ lang: string; id: string }> };

export const metadata: Metadata = { title: "ID Verification", robots: { index: false, follow: false } };

const copy = {
  hi: { ok: "सत्यापित सदस्य", okNote: "ये LIVE NK NEWS की टीम के सक्रिय सदस्य हैं।", no: "सत्यापन नहीं हुआ", noNote: "इस ID का कोई सक्रिय सदस्य नहीं है। इस कार्ड पर भरोसा न करें।", error: "अभी जाँच नहीं हो पा रही। थोड़ी देर बाद फिर कोशिश करें।", note: "कार्ड पर लिखा नाम इस पेज से मिलाएँ। यह सरकारी प्रेस मान्यता नहीं है।" },
  en: { ok: "Verified member", okNote: "This person is an active member of the LIVE NK NEWS team.", no: "Not verified", noNote: "There is no active member with this ID. Do not trust this card.", error: "The check could not be completed. Please try again shortly.", note: "Match the name on the card with this page. This is not a government press accreditation." },
};

export default async function Verify({ params }: Props) {
  const p = await params;
  const lang = toLang(p.lang);
  const t = copy[lang];
  const valid = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(p.id);
  const member = valid ? await verifyMember(p.id) : null;
  return (
    <div className="mx-auto max-w-sm rounded border border-line bg-white p-6 text-center">
      <Mark className="mx-auto mb-4 h-12" />
      {member === undefined ? <p role="alert">{t.error}</p> : member ? (
        <>
          <h1 className="text-2xl text-[#15803d]">✓ {t.ok}</h1>
          <p className="mt-4 text-2xl font-bold">{member.name}</p>
          <p className="text-muted">{publicTitle(lang, member.designation, member.role_code)} · {memberCode(p.id)}</p>
          <p className="mt-3 text-sm">{t.okNote}</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl text-accent">✕ {t.no}</h1>
          <p className="mt-3 text-sm">{t.noNote}</p>
        </>
      )}
      <p className="mt-5 border-t border-line pt-3 text-xs text-muted">{t.note}</p>
    </div>
  );
}
