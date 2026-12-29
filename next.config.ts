import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Do not announce the framework in every response.
  poweredByHeader: false,
  experimental: {
    // The report form uploads up to 3 photos (about 0.5 MB each after the
    // browser shrinks them). The default limit is 1 MB.
    serverActions: { bodySizeLimit: "8mb" },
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
