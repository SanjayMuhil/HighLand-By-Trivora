import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      {
        source: "/properties/high-guesthouse",
        destination: "/properties/highland",
        permanent: true,
      },
      {
        source: "/company/how-to-reach",
        destination: "/company/contact",
        permanent: true,
      },
      {
        source: "/company/nearby-places",
        destination: "/company/contact",
        permanent: true,
      },
    ];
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
