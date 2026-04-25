import Link from "next/link";
import { APP_CONFIG } from "@/config/app";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="text-center">
        <p className="text-[12px] font-semibold uppercase tracking-[3px] text-[#1a2332]/30">404</p>
        <h1 className="mt-3 text-[24px] font-semibold text-[#1a2332]">Page not found</h1>
        <p className="mt-2 text-[14px] text-[#6B7280]">The page you are looking for does not exist.</p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#1a2332] px-6 text-[14px] font-semibold text-white transition-all hover:bg-[#2a3442] min-h-[44px]"
        >
          Back to {APP_CONFIG.name}
        </Link>
      </div>
    </div>
  );
}
