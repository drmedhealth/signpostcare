import type { NextConfig } from "next";

/**
 * The portal is a static export (`out/`): no API routes, no server actions,
 * no database. The only server-side piece of SignpostCare is the optional,
 * stateless relay in /relay, which each clinic deploys with its own key.
 */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: false,
  reactStrictMode: true,
  poweredByHeader: false,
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
