/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["three"],
  compress: true,
  poweredByHeader: false,
  images: { minimumCacheTTL: 604800, formats: ["image/webp"] },
  async headers() { return [{ source: "/assets/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }]; },
  // server/lib/core.js reads db/migrations.sql from process.cwd() at
  // runtime (ensureSchema); make sure it is traced into the API
  // function bundle on Vercel.
  outputFileTracingIncludes: {
    "/api/[...path]": ["./db/**"],
  },
};
export default nextConfig;
