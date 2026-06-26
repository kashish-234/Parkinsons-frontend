import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow images from any HTTPS source (covers avatar URLs, etc.)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  // Suppress Supabase realtime hydration warning in dev
  experimental: {
    // appDir is default in Next 14+, no need to enable
  },
};

export default nextConfig;
