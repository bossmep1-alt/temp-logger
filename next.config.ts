import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Use webpack (not Turbopack) — Turbopack crashes on Thai characters in file paths
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
