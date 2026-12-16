import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained build (server.js) that runs WITHOUT node_modules.
  // Needed for low-RAM free hosts like bot-hosting.net (256 MB RAM / 512 MB disk).
  output: "standalone",
  serverExternalPackages: ["@whiskeysockets/baileys"],
  // Trim dev-only noise from the production bundle
  productionBrowserSourceMaps: false,
  compress: true,
};

export default nextConfig;
