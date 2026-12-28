import "@fontsource/source-serif-4/700.css";
import "@fontsource/noto-serif-devanagari/700.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "../globals.css";
import type { Metadata } from "next";
import { catchPrompt } from "@/lib/install";

export const metadata: Metadata = { title: "Newsroom | LIVE NK NEWS", robots: { index: false, follow: false }, manifest: "/newsroom.webmanifest", appleWebApp: { title: "NK Desk" }, icons: { apple: "/desk-192.png" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: catchPrompt }} />
        {children}
      </body>
    </html>
  );
}
