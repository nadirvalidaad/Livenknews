import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [{ source: "/", destination: "/hi", permanent: false }];
  },
};
export default config;
