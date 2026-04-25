import type { Metadata } from "next";
import { APP_CONFIG } from "@/config/app";
import Navbar from "@/components/shared/navbar";

export const metadata: Metadata = {
  title: {
    default: `Sign in | ${APP_CONFIG.name}`,
    template: `%s | ${APP_CONFIG.name}`,
  },
  description: `Sign in or create an account on ${APP_CONFIG.name} to discover and book skilled professionals.`,
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen bg-white"
    >
      <Navbar />

      {/* Content - vertically centered within remaining viewport */}
      <div className="flex h-[calc(100vh-60px)] items-center justify-center px-4">
        {children}
      </div>
    </div>
  );
}
