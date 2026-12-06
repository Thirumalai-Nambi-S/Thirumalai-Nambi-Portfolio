import mdx from "@next/mdx";

const withMDX = mdx({
  extension: /\.mdx?$/,
  options: {},
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],

  reactStrictMode: true,

  // Hide the dev-only floating "N" badge so it never sits on top of the Games button.
  devIndicators: false,

  // Allow the Next.js dev server (HMR) to be reached from these origins.
  // Prevents "Blocked cross-origin request" warnings/HMR failures when
  // accessing the dev server via 127.0.0.1, a LAN IP, etc.
  allowedDevOrigins: ["localhost", "127.0.0.1"],

  experimental: {
    optimizePackageImports: ["react-icons"],
  },

  images: {
    formats: ["image/avif", "image/webp"],
    // optimised images are cached for 30 days instead of the 60s default
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  // Long-lived caching for static media so repeat visits don't re-download it.
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/images/:path*", headers: cache },
      { source: "/fonts/:path*", headers: cache },
    ];
  },

  // Required for Next.js 16 when webpack config is injected by plugins
  turbopack: {},
};

export default withMDX(nextConfig);