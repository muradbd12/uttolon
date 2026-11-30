import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // firebase-admin-এর মতো ভারী Node SDK Next.js-এর bundler দিয়ে বান্ডল
  // করার চেষ্টা করলে প্রায়ই Vercel-এ silently ভেঙে যায় (build-এ ধরা
  // পড়ে না, শুধু আসল request-এর সময় fail করে) — তাই এটাকে বান্ডলের
  // বাইরে রাখা হলো, Node নিজে থেকে require করবে।
  serverExternalPackages: ["firebase-admin"],

  // Safe security headers for every page: no MIME sniffing, no framing of the site inside other
  // sites (clickjacking), less data in the Referer header, camera/microphone/location switched
  // off (the site never uses them), and HTTPS-only for a year.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
