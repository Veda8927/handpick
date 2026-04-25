"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PlayCircle } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { resetStoryPlayed } from "@/components/shared/story-intro";

const footerLinks: { label: string; href: string; mobile?: boolean }[] = [
  { label: "Browse", href: "/browse", mobile: true },
  { label: "Categories", href: "/categories" },
  { label: "Join as a pro", href: "/join", mobile: true },
  { label: "Sign in", href: "/login" },
];

const footerYear = "2026";

export default function Footer() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const revealProps =
    shouldReduceMotion === false
      ? {
        initial: { opacity: 0, y: 14 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.5 },
        transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const },
      }
      : {};

  return (
    <footer
      className="relative isolate overflow-hidden bg-[#FFFFFF] px-0.5 pb-1.5 pt-5 text-[#1a2332] md:px-[3px] md:pb-2 md:pt-7 lg:px-1 lg:pt-8 xl:pt-10"
    >
      {/* Layered background: soft cool wash below + warm upper halo behind the wordmark */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 95% 65% at 50% 85%, rgba(214,232,245,0.28) 0%, rgba(214,232,245,0) 72%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[55%]"
        style={{
          background:
            "radial-gradient(ellipse 60% 100% at 50% 0%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center">
        {/* Oversized wordmark — rises up from behind the glass card as the
            footer scrolls into view. The card sits on top of its lower ~35%,
            so translating the wordmark down initially tucks it almost fully
            behind the card; the whileInView animation then lifts it into
            place. */}
        <div className="relative inline-block">
          <motion.p
            aria-hidden
            initial={shouldReduceMotion ? false : { y: "42%", opacity: 0 }}
            whileInView={shouldReduceMotion ? undefined : { y: "0%", opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] as const }}
            className="pointer-events-none relative z-0 mb-0 select-none whitespace-nowrap pt-2 font-semibold leading-[0.92] tracking-[-0.055em] text-[64px] sm:text-[108px] sm:tracking-[-0.06em] md:text-[148px] lg:text-[190px] xl:text-[228px]"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(26,35,50,0.42) 0%, rgba(26,35,50,0.36) 12%, rgba(28,40,60,0.28) 26%, rgba(30,44,66,0.18) 42%, rgba(32,48,72,0.095) 58%, rgba(34,52,78,0.035) 72%, rgba(26,35,50,0) 86%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
              color: "transparent",
            }}
          >
            {APP_CONFIG.name}
          </motion.p>

          {/* "Why" eyebrow — bare icon + label at the top-left of the wordmark,
              no pill chrome, just a utility tag that reveals the story. */}
          <motion.button
            type="button"
            onClick={() => {
              resetStoryPlayed();
              if (typeof window !== "undefined") window.location.reload();
            }}
            aria-label={`Why ${APP_CONFIG.name}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.45, delay: 1.1, ease: [0.16, 1, 0.3, 1] as const }}
            className="pointer-events-auto absolute -top-3 left-1 inline-flex items-center gap-1 whitespace-nowrap text-[9px] uppercase tracking-[2px] text-[#1a2332]/55 transition-colors hover:text-[#1a2332] sm:-top-0 sm:left-auto sm:right-full sm:top-[8%] sm:mr-2 sm:text-[10px] sm:tracking-[2.5px] md:top-[10%] md:mr-3 lg:top-[12%]"
          >
            <PlayCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>Why</span>
          </motion.button>
        </div>

        {/* Light glass card — top edge cuts through the lower ~35% of the word */}
        <section
          aria-labelledby="footer-heading"
          className="relative z-10 -mt-[6px] w-full text-center sm:-mt-[10px] md:-mt-[16px] lg:-mt-[22px] xl:-mt-[28px]"
        >
          {/* Card background + border — fades into the white section at the bottom */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] border border-[#1a2332]/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(26,35,50,0.02),0_1px_2px_rgba(26,35,50,0.04),0_8px_24px_-12px_rgba(26,35,50,0.08),0_28px_72px_-28px_rgba(26,35,50,0.18)] backdrop-blur-md"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.88) 40%, rgba(252,253,255,0.78) 100%)",
              WebkitMaskImage:
                "linear-gradient(180deg, #000 0%, #000 74%, rgba(0,0,0,0.55) 91%, rgba(0,0,0,0) 100%)",
              maskImage:
                "linear-gradient(180deg, #000 0%, #000 74%, rgba(0,0,0,0.55) 91%, rgba(0,0,0,0) 100%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#1a2332]/[0.14] to-transparent"
          />

          <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-2.5 py-9 sm:px-4 sm:py-11 md:px-5 md:py-12 lg:py-14">
            <motion.h2
              id="footer-heading"
              {...revealProps}
              className="text-[22px] font-semibold leading-[1.06] tracking-[-0.02em] text-[#1a2332] sm:text-[30px] md:text-[38px] lg:text-[46px]"
            >
              The person behind the skill.
            </motion.h2>
            <motion.p
              {...(shouldReduceMotion
                ? {}
                : {
                  ...revealProps,
                  transition: { duration: 0.28, delay: 0.05, ease: [0.16, 1, 0.3, 1] as const },
                })}
              className="mt-4 hidden max-w-md text-[11px] leading-relaxed text-[#1a2332]/55 sm:block sm:text-[12px]"
            >
              Real portfolios. Transparent prices. One trusted professional at a time.
            </motion.p>

            <motion.div
              {...(shouldReduceMotion
                ? {}
                : {
                  ...revealProps,
                  transition: { duration: 0.28, delay: 0.08, ease: [0.16, 1, 0.3, 1] as const },
                })}
              className="mt-7 flex w-full max-w-[520px] flex-col gap-2.5 sm:flex-row sm:gap-4"
            >
              <Link
                href="/browse"
                className="group inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1a2332] px-8 text-[11px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(26,35,50,0.08),0_10px_28px_-10px_rgba(26,35,50,0.35)] transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#202938] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_4px_rgba(26,35,50,0.1),0_14px_32px_-10px_rgba(26,35,50,0.4)] active:translate-y-0 active:scale-[0.98] sm:min-h-[44px] sm:text-[12px]"
              >
                Find your person
              </Link>
              <Link
                href="/join"
                className="hidden min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#1a2332]/[0.12] bg-white/70 px-8 text-[11px] font-medium text-[#1a2332]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(26,35,50,0.03)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-[1px] hover:border-[#1a2332]/25 hover:bg-white hover:text-[#1a2332] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_12px_-4px_rgba(26,35,50,0.08)] active:translate-y-0 sm:inline-flex sm:min-h-[44px] sm:text-[12px]"
              >
                Join as a pro
              </Link>
            </motion.div>

            <nav
              aria-label="Footer navigation"
              className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[10px] text-[#1a2332]/50 sm:text-[11px]"
            >
              {footerLinks.map((item, index) => (
                <span
                  key={item.href}
                  className={`inline-flex items-center gap-3 ${item.mobile ? "" : "hidden sm:inline-flex"}`}
                >
                  {index > 0 && <Dot />}
                  <Link href={item.href} className="transition-colors hover:text-[#1a2332]">
                    {item.label}
                  </Link>
                </span>
              ))}
            </nav>
          </div>
        </section>

        {/* Minimal footer bar — hugs the card bottom */}
        <div className="mt-1 flex w-full flex-col items-center justify-between gap-0.5 px-1 text-[9px] leading-none text-[#1a2332]/40 sm:flex-row sm:text-[10px]">
          <p>
            &copy; {footerYear} {APP_CONFIG.name}
          </p>
          <a
            href={`mailto:${APP_CONFIG.supportEmail}`}
            className="transition-colors hover:text-[#1a2332]"
          >
            {APP_CONFIG.supportEmail}
          </a>
        </div>
      </div>
    </footer>
  );
}

function Dot() {
  return <span aria-hidden="true" className="h-0.5 w-0.5 rounded-full bg-[#1a2332]/30" />;
}

function useHydratedReducedMotion() {
  const [shouldReduceMotion, setShouldReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setShouldReduceMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);

    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  return shouldReduceMotion;
}
