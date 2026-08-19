import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app never renders untrusted PDFs itself; originals are served through
  // short-lived, single-object signed URLs minted after an authorisation
  // check (audit S8). Keep this policy tight from the first commit.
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
