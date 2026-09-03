import os from "node:os";
import type { NextConfig } from "next";

function devOrigins(): string[] {
  const found = new Set<string>();

  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === "IPv4" && !net.internal) found.add(net.address);
    }
  }

  for (const extra of (process.env.DEV_ORIGINS ?? "").split(",")) {
    const trimmed = extra.trim();
    if (trimmed) found.add(trimmed);
  }

  return [...found];
}

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins(),

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
