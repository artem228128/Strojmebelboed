import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The packed catalogue is read with fs at request time: make sure it ships with the server code.
  outputFileTracingIncludes: { "/**": ["./catalog/products.jsonl.gz", "./catalog/i18n.json", "./catalog/cfg-materials.json"] },
  partialPrefetching: true,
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
