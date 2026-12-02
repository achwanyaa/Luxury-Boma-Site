import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Packages that must run as plain Node modules on the server.
  serverExternalPackages: ["@react-pdf/renderer", "@electric-sql/pglite", "postgres"],
  // Files the quote PDF reads at run time: the logo and the two brand fonts.
  outputFileTracingIncludes: {
    "/q/[token]": [
      "./public/brand/logo-full.png",
      "./node_modules/@fontsource/jost/files/jost-latin-*-normal.woff",
      "./node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff",
    ],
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
