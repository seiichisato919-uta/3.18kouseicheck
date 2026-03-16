import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disable Turbopack for build (Japanese path issue)
  turbopack: undefined,
};

export default nextConfig;
