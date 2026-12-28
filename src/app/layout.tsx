import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import SmartsuppWidget from "@/components/smartsupp-widget";
import { LanguageProvider } from "@/components/i18n-provider";

export const metadata: Metadata = {
  title: "Denary Drill Capital Markets (DDCM)",
  description: "A modern crypto trading workspace to explore markets, manage a portfolio, and access trading tools.",
  applicationName: "DDCM",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "DDCM", statusBarStyle: "default" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body suppressHydrationWarning><LanguageProvider>{children}<SmartsuppWidget/></LanguageProvider></body></html>;
}
