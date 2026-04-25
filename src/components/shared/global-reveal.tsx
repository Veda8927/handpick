"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * GlobalReveal — site-wide scroll reveal.
 *
 * Key insight: we only HIDE elements that are below the fold. Above-fold
 * elements are marked `is-revealed` directly and never get the hiding
 * `data-reveal` attribute — that eliminates the "visible → hidden → visible"
 * flash that happens when you try to transition an element that React has
 * already rendered at its final state.
 *
 * Works in every browser (no `animation-timeline` dependency). Users with
 * reduced motion see content statically.
 *
 * Hydration safety: the first run is deferred past React's streaming
 * hydration via a double `requestAnimationFrame`, so we never mutate
 * attributes on nodes React is still reconciling. We also avoid a
 * MutationObserver (which fires mid-hydration and causes attribute
 * mismatches) in favour of a pathname-scoped re-run.
 */
export default function GlobalReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    const shouldSkip = (el: Element): boolean => {
      if (el.hasAttribute("data-no-reveal")) return true;
      if (el.hasAttribute("data-reveal")) return true;
      if (el.closest("[data-story-intro]")) return true;
      if (el.closest("header")) return true;
      if (el.closest("nav")) return true;
      return false;
    };

    const selectorList =
      "section, article, form, .scroll-reveal, [data-card], [data-reveal-auto], [data-reveal-group] > *";

    // Auto-tag: most pages in this project use <div> wrappers instead of
    // semantic <section>s, so they'd be invisible to the selector above.
    // Walk each page root (the AppTransitionShell's .min-h-full) down
    // through single-child wrappers until we find the first "content
    // container" (an element with 2+ element children) and mark those
    // children as reveal targets. Headers/navs/footers are skipped so
    // site chrome never animates.
    const autoTagPageContent = () => {
      document.querySelectorAll(".min-h-full").forEach((root) => {
        let node: Element | null = root.firstElementChild;
        let guard = 0;
        while (node && node.children.length === 1 && guard < 6) {
          node = node.firstElementChild;
          guard++;
        }
        if (!node || node.children.length < 2) return;
        Array.from(node.children).forEach((child) => {
          const tag = child.tagName;
          if (
            tag === "HEADER" ||
            tag === "NAV" ||
            tag === "FOOTER" ||
            tag === "SCRIPT" ||
            tag === "STYLE"
          )
            return;
          if (child.hasAttribute("data-no-reveal")) return;
          if (!child.hasAttribute("data-reveal-auto")) {
            child.setAttribute("data-reveal-auto", "");
          }
        });
      });
    };

    const run = () => {
      if (cancelled) return;

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer?.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.01 }
      );

      autoTagPageContent();

      const viewportH =
        window.innerHeight || document.documentElement.clientHeight;

      document.querySelectorAll(selectorList).forEach((el) => {
        if (shouldSkip(el)) return;

        const rect = el.getBoundingClientRect();
        const isInView = rect.top < viewportH * 0.92 && rect.bottom > 0;

        if (isInView) {
          // Already on screen — don't hide it, just flag as revealed.
          el.classList.add("is-revealed");
        } else {
          // Below the fold — safe to hide, then observe. The transition
          // plays when the element enters the viewport.
          el.setAttribute("data-reveal", "");
          observer?.observe(el);
        }
      });
    };

    // Defer past React's streaming hydration. Two rAFs + a microtask
    // is enough for the App Router to finish its first commit on both
    // initial page loads and client-side route transitions — any earlier
    // and we'd race hydration and mutate attributes React is still
    // comparing, producing a hydration mismatch warning.
    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        run();
      });
      // Track raf2 on the outer closure via reassignment trick:
      // cancellation handled via `cancelled` flag above.
      void raf2;
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
