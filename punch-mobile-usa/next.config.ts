import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // keep `next dev` from writing an AGENTS.md into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
} as NextConfig;

export default nextConfig;
