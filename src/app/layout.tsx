import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "sonner";
import { shortTagline, siteName, siteUrl, tagline } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s — ${siteName}`,
  },
  description: tagline,
  applicationName: siteName,
  keywords: [
    "medical records organiser",
    "personal health record",
    "lab report tracker",
    "health insurance claim documents",
    "caregiver health records",
    "prescription organiser India",
  ],
  authors: [{ name: siteName }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName,
    title: `${siteName} — ${shortTagline}`,
    description: tagline,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — ${shortTagline}`,
    description: tagline,
  },
  robots: { index: false, follow: false },
  category: "health",
};

export const viewport: Viewport = {
  themeColor: "#16131f",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" className={`dark ${GeistMono.variable}`}>
      <body className="antialiased">
        <NuqsAdapter>
          {children}
          <Toaster
            position="bottom-right"
            offset={20}
            gap={10}
            toastOptions={{ duration: 5000 }}
          />
        </NuqsAdapter>
      </body>
    </html>
  );
}
