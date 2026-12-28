import Link from "next/link";
import { Mark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="grid justify-items-center gap-4 py-12 text-center">
      <Mark className="h-14" />
      <p className="font-brand text-6xl font-extrabold text-navy">404</p>
      <h1 className="text-xl">यह पेज नहीं मिला · Page not found</h1>
      <div className="flex gap-2">
        <Link href="/hi" className="btn-primary">होम पर जाएँ</Link>
        <Link href="/en" className="btn">Go to home</Link>
      </div>
    </div>
  );
}
