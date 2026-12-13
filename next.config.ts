import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/:key.txt", destination: "/api/indexnow/:key" }];
  },
  async redirects() {
    return [
      // Glossary-type guides live under /glossary/{slug}; the old /news/{slug}
      // URLs must 301 there so ranking signals consolidate on one URL.
      // The AI guide is a glossary entry now, not a news item.
      {
        source: "/news/artificial-intelligence",
        destination: "/glossary/artificial-intelligence",
        permanent: true,
      },
      {
        source: "/news/best-ai-agents",
        destination: "/glossary/best-ai-agents",
        permanent: true,
      },
      {
        source: "/news/best-ai-image-generators",
        destination: "/glossary/best-ai-image-generators",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;

// Initialise OpenNext Cloudflare for local dev (no-op in plain `next dev`)
if (process.env.NODE_ENV === "development") {
  import("@opennextjs/cloudflare").then((m) =>
    m.initOpenNextCloudflareForDev?.(),
  );
}
