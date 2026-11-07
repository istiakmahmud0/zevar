import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Classic dynamic rendering: cookies()/DB access marks routes dynamic automatically.
     cacheComponents (Next 16 default) requires Suspense/"use cache" per page — the
     codebase targets classic semantics (see docs/superpowers/plans). */
  cacheComponents: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
