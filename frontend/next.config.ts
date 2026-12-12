import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Don't let `next dev` write AGENTS.md / upgrade notes into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // A config redirect, not redirect() in a page: no NEXT_REDIRECT noise with cacheComponents.
  async redirects() {
    return [{ source: "/", destination: "/workspace", permanent: false }];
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
