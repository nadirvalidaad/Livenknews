import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // Search engines stay out until launch; chat apps may read pages to build link previews.
  return { rules: [{ userAgent: ["facebookexternalhit", "WhatsApp", "Twitterbot", "TelegramBot"], allow: "/" }, { userAgent: "*", disallow: "/" }] };
}
