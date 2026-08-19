import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Parchi",
  description: "A personal health record organiser, for whoever is carrying the folder.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
