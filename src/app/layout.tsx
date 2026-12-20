import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { WorkspaceProvider } from "@/components/workspace-provider";
import { getDashboardData } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Noor — Tilawa & Hifz ensemble", template: "%s · Noor" },
  description: "Lisez le Coran, mémorisez, gardez vos marque-pages et suivez votre progression en cercle.",
};

export const viewport: Viewport = {
  themeColor: "#0c241d",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const data = await getDashboardData();
  return (
    <html lang="fr">
      <body className="font-sans antialiased">
        <WorkspaceProvider initialData={data}>
          <AppShell>{children}</AppShell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
