import type { NextConfig } from "next";

const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep Next from treating a parent folder as the workspace root.
  turbopack: { root: import.meta.dirname },
  // The back office is private: keep it out of every search index.
  async headers() {
    return [
      { source: "/admin/:path*", headers: noIndex },
      { source: "/api/admin/:path*", headers: noIndex },
    ];
  },
};

export default nextConfig;
