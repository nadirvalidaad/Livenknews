import type { NextConfig } from "next";

const config: NextConfig = {
  // The Hindi home page is served AT "/", not redirected to: site verification reads that address.
  async rewrites() {
    return [{ source: "/", destination: "/hi" }];
  },
};
export default config;
