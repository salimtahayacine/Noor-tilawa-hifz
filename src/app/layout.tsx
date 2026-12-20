import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Noor — Tilawa & Hifz ensemble", template: "%s · Noor" },
  description: "Lisez le Coran, mémorisez, gardez vos marque-pages et suivez votre progression en cercle.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0c241d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
