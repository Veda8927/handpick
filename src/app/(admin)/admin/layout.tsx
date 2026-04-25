"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_CONFIG } from "@/config/app";
import { ShieldCheck, CalendarCheck, BarChart3, Users, LogOut, Briefcase, Star, Tags } from "lucide-react";
import { motion } from "framer-motion";
import { signOut } from "@/app/(auth)/actions";

const NAV_ITEMS = [
  { href: "/admin/approvals", label: "Approvals", icon: ShieldCheck },
  { href: "/admin/providers", label: "Providers", icon: Briefcase },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/taxonomy", label: "Tags", icon: Tags },
  { href: "/admin/reports", label: "KPIs", icon: BarChart3 },
] as const;

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Sidebar - desktop */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[220px] flex-col border-r border-gray-100 bg-white md:flex">
        <div className="px-5 py-5">
          <Link href="/" className="group flex items-center gap-2">
            <span className="text-[18px] font-semibold tracking-[-0.01em] text-[#1a2332]">{APP_CONFIG.name}</span>
            <span className="rounded-md bg-[#1a2332]/5 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#6B7280]">Admin</span>
          </Link>
        </div>

        <nav className="mt-2 flex-1 space-y-0.5 px-3">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[14px] transition-colors duration-200 ${
                  isActive ? "font-medium text-[#1a2332] bg-[#FAFAFA]" : "text-[#9CA3AF] hover:text-[#6B7280] hover:bg-[#FAFAFA]/60"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-sidebar-active"
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#1a2332]"
                    transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                  />
                )}
                <Icon className={`h-[18px] w-[18px] ${isActive ? "text-[#1a2332]/50" : "text-[#1a2332]/20"}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 px-3 py-3">
          <form action={signOut}>
            <button type="submit" className="flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3 text-[14px] text-[#9CA3AF] transition-colors duration-200 hover:text-[#6B7280] hover:bg-[#FAFAFA]/60">
              <LogOut className="h-[18px] w-[18px] text-[#1a2332]/20" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <main className="pb-28 md:pl-[220px] md:pb-0">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 lg:px-8 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile tabs — scrolls horizontally because the admin nav has 7+ items */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-100 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="flex items-stretch gap-1 overflow-x-auto px-2 py-1.5 scrollbar-hide">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 px-2 text-[10px] font-medium transition-colors duration-200 ${
                  isActive ? "text-[#1a2332]" : "text-[#9CA3AF]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-mobile-tab"
                    className="absolute -top-1.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-[#1a2332]"
                    transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                  />
                )}
                <Icon className={`h-[18px] w-[18px] ${isActive ? "stroke-[2.5]" : ""}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <form action={signOut} className="contents">
            <button
              type="submit"
              className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 px-2 text-[10px] font-medium text-[#9CA3AF] transition-colors duration-200 hover:text-[#6B7280]"
              aria-label="Sign out"
            >
              <LogOut className="h-[18px] w-[18px]" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </nav>
    </div>
  );
}
