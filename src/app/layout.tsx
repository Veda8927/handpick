import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { APP_CONFIG } from "@/config/app";
import AppTransitionShell from "@/components/shared/app-transition-shell";
import GlobalReveal from "@/components/shared/global-reveal";
import ClickSpark from "@/components/shared/click-spark";
import "./globals.css";

// docs/UIUX.md mandates the system font stack, preferring Inter. We load
// Inter from Google Fonts with a narrow weight list: only 400 (regular),
// 500 (medium for subtle emphasis), and 600 (semibold for headings).
// 700/800/900 are forbidden by the design standards and are not loaded so
// nothing in the codebase can accidentally use them.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: APP_CONFIG.name,
    template: `%s | ${APP_CONFIG.name}`,
  },
  description: APP_CONFIG.description,
  openGraph: {
    type: "website",
    siteName: APP_CONFIG.name,
    title: APP_CONFIG.name,
    description: APP_CONFIG.description,
    url: APP_CONFIG.url,
  },
  twitter: {
    card: "summary_large_image",
    title: APP_CONFIG.name,
    description: APP_CONFIG.description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      style={{
        // Alias legacy font variables to Inter so every existing reference
        // (--font-display, --font-body, --font-raleway) resolves without
        // touching every component style.
        ["--font-display" as string]: "var(--font-inter)",
        ["--font-body" as string]: "var(--font-inter)",
        ["--font-raleway" as string]: "var(--font-inter)",
      }}
    >
      <body
        className="min-h-full flex flex-col bg-white text-gray-900"
        style={{
          fontFamily:
            "var(--font-inter), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        <GlobalReveal />
        <ClickSpark />
        <AppTransitionShell>{children}</AppTransitionShell>
      </body>
    </html>
  );
}
