/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.dottnest.com" }],
        destination: "https://dottnest.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
