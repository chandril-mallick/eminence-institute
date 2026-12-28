/** @type {import('next').NextConfig} */
// Static export: the whole app (marketing site + Firebase login, mock tests,
// admin, realtime scorecard) runs client-side against Firebase Auth/Firestore,
// so it can be hosted on Cloudflare Pages' CDN with no origin server. This is
// what lets 200 students load the exam simultaneously — pages come from the
// edge cache and only small Firestore reads/writes hit the backend.
// Cache headers that used to live here now live in public/_headers (Cloudflare).
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  compress: true,
  poweredByHeader: false,
  experimental: { optimizePackageImports: ["@astryxdesign/core", "motion"] },
};
export default nextConfig;
