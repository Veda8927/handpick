"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Smooth scroll provider using Lenis + GSAP ScrollTrigger.
 *
 * Wraps the entire app to provide butter-smooth scrolling.
 * Automatically respects prefers-reduced-motion.
 * Syncs Lenis with GSAP ticker so ScrollTrigger reads accurate scroll position.
 * Framer Motion's useScroll continues to work via native scroll events Lenis dispatches.
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Respect prefers-reduced-motion
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // exponential ease-out
      lerp: 0.1, // interpolation factor (lower = smoother, higher = snappier)
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    // Update ScrollTrigger on every Lenis scroll event
    lenis.on("scroll", ScrollTrigger.update);

    // Drive Lenis from GSAP's ticker (single RAF loop for everything)
    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000); // gsap.ticker uses seconds, Lenis expects ms
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    // Expose to window for debugging
    (window as unknown as { lenis?: Lenis }).lenis = lenis;

    return () => {
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
