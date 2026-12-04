import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/careerverse/world", destination: "/api/careerverse/index.html" },
      { source: "/careerverse/:path*", destination: "/api/careerverse/:path*" },
    ];
  },
};

export default nextConfig;
