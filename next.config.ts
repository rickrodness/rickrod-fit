import type { NextConfig } from "next";

/**
 * Static export. `next build` writes HTML, CSS, and JS to `out/`.
 * There is no Next.js server in production: CloudFront serves those files
 * from a private S3 bucket. See docs/ARCHITECTURE.md.
 *
 * `trailingSlash` emits `/about/index.html` instead of `/about.html`.
 * The CloudFront function in infra/functions/viewer-request.js depends on
 * that shape. If you turn this off, change the function to append `.html`.
 *
 * Cache Components and partial prefetching are the Next.js 16 defaults in
 * a fresh app, and they are not supported with `output: "export"`.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    // The default image optimizer needs a server. We have none.
    unoptimized: true,
  },
  cacheComponents: false,
  partialPrefetching: false,
  // next-mdx-remote still needs this under Turbopack.
  transpilePackages: ["next-mdx-remote"],
  reactStrictMode: true,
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
