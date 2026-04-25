"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useMotionTemplate, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { APP_CONFIG } from "@/config/app";
// Font stack comes from the root layout (--font-inter). No inline
// fontFamily overrides here — the body cascade handles it.

/*
 * Handpick Scroll Story
 *
 * Typography contrast system (1.6x ratio):
 * - Secondary (body): 16px, font-weight 400
 * - Secondary bold (between): 16px, font-weight 600
 * - Primary (headline): 16 × 1.6 = ~26px base, scaled with clamp, font-weight 700
 *
 * Scene 5 → homepage handoff:
 * Scene 5 fades away while the real homepage hero underneath is revealed.
 */

// sessionStorage-backed flag — persists across refreshes inside the same
// tab, but a brand-new tab/window starts fresh. Ideal for "play the story
// once per visit" UX.
const STORAGE_KEY = "handpick:story-played";

export function hasStoryPlayed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

// Back-compat: some callers still import `storyPlayedThisSession` as a plain
// boolean. It stays false until the story actually finishes in this runtime —
// do NOT sync with sessionStorage at module load time, or the SSR/client
// hydration pass will see different initial values and explode.
export let storyPlayedThisSession = false;

// Each scene's plateau (full-opacity hold zone). If the user stops scrolling
// anywhere inside a plateau, leave them alone — they're parked at a scene.
// Only snap when they stop inside a transition gap BETWEEN plateaus.
// Scene 1 gets a wider plateau because smooth-scroll momentum was carrying
// users past it before they could catch their breath.
const PLATEAUS: Array<[number, number]> = [
  [0.08, 0.22], // scene 1 (widened)
  [0.26, 0.40], // scene 2
  [0.46, 0.60], // scene 3
  [0.66, 0.80], // scene 4
  [0.86, 0.94], // scene 5
];

export function markStoryPlayedThisSession() {
  storyPlayedThisSession = true;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* storage unavailable — silently no-op */
  }
  window.dispatchEvent(new CustomEvent("handpick:story-played-change"));
}

export function resetStoryPlayed() {
  storyPlayedThisSession = false;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* no-op */
  }
  window.dispatchEvent(new CustomEvent("handpick:story-played-change"));
}

interface StoryIntroProps {
  onLogoLanded?: (landed: boolean) => void;
  onFlightStart?: (started: boolean) => void;
  onStoryDone?: () => void;
}

export default function StoryIntro({ onLogoLanded, onFlightStart, onStoryDone }: StoryIntroProps) {
  const ref = useRef<HTMLDivElement>(null);
  // SSR-safe: always start false so first server + client render match. The
  // effect below upgrades to true immediately on mount if the story has
  // already played in this tab (sessionStorage flag).
  const [storyDone, setStoryDone] = useState(false);

  useEffect(() => {
    if (storyPlayedThisSession || hasStoryPlayed()) {
      setStoryDone(true);
      onLogoLanded?.(true);
    }
  }, [onLogoLanded]);
  const { scrollY } = useScroll();
  const storyProgress = useTransform(scrollY, (currentY) => {
    if (!ref.current || typeof window === "undefined") return 0;

    const range = ref.current.offsetHeight - window.innerHeight;
    if (range <= 0) return 1;

    return Math.min(Math.max((currentY - ref.current.offsetTop) / range, 0), 1);
  });

  // Scene crossfade — wider plateaus give each scene a breather before the next one animates in.
  const s1 = useTransform(storyProgress, [0.06, 0.10, 0.20, 0.22], [0, 1, 1, 0]);
  const s2 = useTransform(storyProgress, [0.22, 0.26, 0.40, 0.42], [0, 1, 1, 0]);
  const s3 = useTransform(storyProgress, [0.42, 0.46, 0.60, 0.62], [0, 1, 1, 0]);
  const s4 = useTransform(storyProgress, [0.62, 0.66, 0.80, 0.82], [0, 1, 1, 0]);
  // Let scene 5 settle, but keep the handoff snappy enough that the blank hero doesn't linger.
  const s5 = useTransform(storyProgress, [0.82, 0.86, 0.94, 0.982], [0, 1, 1, 0]);

  // Staggered reveals
  const useReveal = (base: number, delay = 0) => ({
    opacity: useTransform(storyProgress, [base + delay, base + delay + 0.035], [0, 1]),
    y: useTransform(storyProgress, [base + delay, base + delay + 0.035], [28, 0]),
  });

  // Intro blank "scroll" screen before scene 1
  const introOpacity = useTransform(storyProgress, [0, 0.04, 0.07], [1, 1, 0]);
  // Haikei wash is visible from the very first frame — it's part of the canvas,
  // not tied to the story progressing. The intro screen reads the same
  // soft-blue atmosphere as every scene that follows.
  const haikeiOpacity = 1;

  const s1a = useReveal(0.10);
  const s1b = useReveal(0.10, 0.03);
  const s1c = useReveal(0.10, 0.06);

  const s2a = useReveal(0.26);
  const s2b = useReveal(0.26, 0.03);
  const s2c = useReveal(0.26, 0.06);

  const s3a = useReveal(0.46);
  const s3b = useReveal(0.46, 0.04);

  const s4a = useReveal(0.66);
  const s4b = useReveal(0.66, 0.04);

  // Scene 5 - left logo+tagline, right illustration
  const s5illus = useReveal(0.86);
  const s5taglineOpacity = useTransform(storyProgress, [0.86, 0.90], [0, 1]);
  const s5logoOpacity = useTransform(storyProgress, [0.86, 0.90], [0, 1]);

  // Fade and lift the story shell itself so the hero underneath emerges cleanly,
  // without a white patch peeling across the viewport.
  const storyExitOpacity = useTransform(storyProgress, [0.93, 0.968, 0.982], [1, 0.96, 0]);
  const storyExitY = useTransform(storyProgress, [0.93, 0.982], [0, -36]);
  const storyExitScale = useTransform(storyProgress, [0.93, 0.982], [1, 0.988]);
  const storyExitBlur = useTransform(storyProgress, [0.95, 0.982], [0, 8]);
  const storyExitFilter = useMotionTemplate`blur(${storyExitBlur}px)`;
  const logoColor = "#1a2332";

  const landedRef = useRef(false);
  const flightStartedRef = useRef(false);
  const completionTriggeredRef = useRef(false);

  // Notify parent when the cover begins peeling and when the homepage fully owns the viewport.
  // Trigger slightly BEFORE the cover finishes so hero content starts fading in under the reveal.
  useEffect(() => {
    const unsubscribe = storyProgress.on("change", (v) => {
      // Once story is done, stop reacting to scroll - keep everything "landed"
      if (storyDone) return;

      const flying = v >= 0.93;
      if (flying !== flightStartedRef.current) {
        flightStartedRef.current = flying;
        onFlightStart?.(flying);
      }
      const landed = v >= 0.982;
      if (landed !== landedRef.current) {
        landedRef.current = landed;
        onLogoLanded?.(landed);
      }
      // Once fully complete, notify the page so it can preserve the hero handoff
      // while removing the 650vh story wrapper from the document flow.
      if (v >= 0.982 && !completionTriggeredRef.current) {
        completionTriggeredRef.current = true;
        markStoryPlayedThisSession();
        setStoryDone(true);
        onStoryDone?.();
      }
    });
    // Check initial position (e.g. browser restored scroll)
    const v = storyProgress.get();
    if (v >= 0.93) {
      flightStartedRef.current = true;
      onFlightStart?.(true);
    }
    if (v >= 0.982) {
      landedRef.current = true;
      onLogoLanded?.(true);
    }
    if (v >= 0.982 && !storyDone && !completionTriggeredRef.current) {
      completionTriggeredRef.current = true;
      markStoryPlayedThisSession();
      setStoryDone(true);
      onStoryDone?.();
    }
    return unsubscribe;
  }, [storyProgress, onLogoLanded, onFlightStart, onStoryDone, storyDone]);

  // Scroll breakpoint — each plateau is a forced "rest stop". The moment the
  // user crosses into one from a transition, we kill smooth-scroll momentum
  // and hold them there until a *fresh* scroll gesture is initiated. Feels
  // like natural catches at every scene while keeping smooth-scroll chrome.
  const lastProgressRef = useRef(0);
  const restingAtRef = useRef<number | null>(null);
  const gestureCooldownRef = useRef(false);

  useEffect(() => {
    const unsub = storyProgress.on("change", (p) => {
      if (storyDone) return;
      const prev = lastProgressRef.current;
      lastProgressRef.current = p;

      // Scrolling forward into a plateau?
      for (const [lo, hi] of PLATEAUS) {
        const forwardCross = prev < lo && p >= lo;
        const backwardCross = prev > hi && p <= hi;
        if (forwardCross || backwardCross) {
          if (restingAtRef.current !== lo && !gestureCooldownRef.current) {
            restingAtRef.current = lo;
            gestureCooldownRef.current = true;
            // Freeze scroll momentum for half a second so the user has to
            // give a new scroll gesture to continue.
            const lenis = (window as Window & {
              lenis?: {
                stop?: () => void;
                start?: () => void;
                scrollTo?: (t: number, o?: { duration?: number; immediate?: boolean; force?: boolean }) => void;
              };
            }).lenis;
            if (ref.current) {
              const range = ref.current.offsetHeight - window.innerHeight;
              const targetTop = ref.current.offsetTop + (forwardCross ? lo : hi) * range;
              if (lenis?.scrollTo) {
                lenis.scrollTo(targetTop, { duration: 0.55, force: true });
              } else {
                window.scrollTo({ top: targetTop, behavior: "smooth" });
              }
            }
            if (lenis?.stop) {
              setTimeout(() => lenis.stop?.(), 560);
              setTimeout(() => { lenis.start?.(); gestureCooldownRef.current = false; }, 900);
            } else {
              setTimeout(() => { gestureCooldownRef.current = false; }, 900);
            }
          }
          return;
        }
      }

      // If we're fully outside any plateau, clear the resting marker so the
      // next crossing re-arms the breakpoint.
      const insideAny = PLATEAUS.some(([lo, hi]) => p >= lo && p <= hi);
      if (!insideAny) restingAtRef.current = null;
    });
    return unsub;
  }, [storyProgress, storyDone]);

  // Scroll snap - when scrolling stops, settle to the nearest scene.
  const isSnapping = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const unsubscribe = storyProgress.on("change", (p) => {
      clearTimeout(timer);
      if (isSnapping.current || storyDone) return;

      timer = setTimeout(() => {
        if (isSnapping.current || !ref.current || storyDone) return;
        if (p <= 0.02 || p >= 0.965) return;

        // If the user stopped INSIDE a plateau (scene is fully visible),
        // let them rest there — don't yank them anywhere.
        const insidePlateau = PLATEAUS.some(([lo, hi]) => p >= lo && p <= hi);
        if (insidePlateau) return;

        // Otherwise we're in a transition gap — find the nearest plateau edge
        // and gently settle into it (whichever side is closer).
        let best = (PLATEAUS[0][0] + PLATEAUS[0][1]) / 2;
        let bestDist = Infinity;
        for (const [lo, hi] of PLATEAUS) {
          // Snap to the closer edge of this plateau, not its center — that way
          // users are nudged just into the stable zone, not far across it.
          const target = p < lo ? lo : p > hi ? hi : (lo + hi) / 2;
          const d = Math.abs(p - target);
          if (d < bestDist) { bestDist = d; best = target; }
        }
        if (bestDist < 0.008) return;

        isSnapping.current = true;
        const range = ref.current.offsetHeight - window.innerHeight;
        const nextTop = ref.current.offsetTop + best * range;
        const lenis = (window as Window & {
          lenis?: { scrollTo?: (target: number, options?: { duration?: number; force?: boolean }) => void };
        }).lenis;

        if (lenis?.scrollTo) {
          lenis.scrollTo(nextTop, { duration: 0.7, force: true });
        } else {
          window.scrollTo({ top: nextTop, behavior: "smooth" });
        }
        setTimeout(() => { isSnapping.current = false; }, 750);
      }, 220);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [storyProgress, storyDone]);

  // Once the story shell is mostly transparent, let clicks pass through to the hero below
  const stickyPointerEvents = useTransform(storyProgress, (v) => v > 0.975 ? "none" : "auto");
  const skipOpacity = useTransform(storyProgress, [0, 0.02, 0.82, 0.88], [0, 0.4, 0.4, 0]);

  /*
   * Typography: 1.6x ratio, skip-one boldness
   * Body: 16px / weight 400
   * Body bold: 16px / weight 600 (the "between" weight)
   * Headline: 16 × 1.6 = 26px base, clamp up to 48px / weight 700
   */
  // Typography - mobile first, with a smaller lg step so 1024px keeps a clean gutter.
  const EYE = "text-[11px] font-light uppercase tracking-[3px] text-[#1B6CA8]/60 mb-3 lg:mb-4";
  const H = "text-[32px] sm:text-[40px] md:text-[48px] lg:text-[44px] xl:text-[54px] font-semibold leading-[1.1] tracking-normal text-[#1a2332] text-left w-full block";
  const P = "text-[14px] sm:text-[15px] md:text-[16px] lg:text-[17px] font-normal leading-[1.7] text-[#6B7280] lg:max-w-[420px]";

  // Layout - mobile/tablet: stacked | desktop: side-by-side with tighter center spacing on large screens.
  const TEXT_BLOCK = "absolute top-[55%] left-0 right-0 px-6 sm:px-10 md:px-16 text-left lg:left-24 lg:right-auto lg:top-1/2 lg:w-[50vw] lg:max-w-[480px] lg:-translate-y-1/2 lg:px-0 xl:left-36 2xl:left-48";
  const ILLUS_BLOCK = "absolute top-[5%] bottom-[50%] left-1/2 -translate-x-1/2 w-[75%] sm:w-[60%] md:w-[50%] flex items-center justify-center overflow-visible lg:left-auto lg:right-24 lg:top-1/2 lg:bottom-auto lg:h-[72vh] lg:max-h-[640px] lg:w-[34%] lg:-translate-y-1/2 lg:translate-x-0 xl:right-36 xl:w-[34%] 2xl:right-48";
  const SCENE_IMAGE = "h-full w-full object-contain";
  const HAIKEI = "absolute inset-0 w-full h-full object-cover pointer-events-none";

  return (
    <div ref={ref} data-story-intro style={{ height: "820vh" }} className="pointer-events-none relative z-10" suppressHydrationWarning>
      <motion.div
        className="sticky top-0 h-screen overflow-hidden"
        style={{
          pointerEvents: stickyPointerEvents,
          opacity: storyDone ? 0 : storyExitOpacity,
          y: storyExitY,
          scale: storyExitScale,
          filter: storyExitFilter,
        }}
      >
        {/* ═══════ Shared background: white canvas + recolored haikei peaks ═══════ */}
        <div className="absolute inset-0 bg-[#FFFFFF]" aria-hidden>
          <motion.div className="absolute inset-0" style={{ opacity: haikeiOpacity }}>
            <Image src="/story/patterns/peaks-soft.svg" alt="" fill sizes="100vw" className={HAIKEI} />
          </motion.div>
        </div>

        {/* ═══════ SCENE 0 — intro blank "scroll" screen ═══════ */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: introOpacity }}
        >
          <div className="flex flex-col items-center gap-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.35em] text-[#1a2332]/50">
              Scroll to begin
            </span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              className="h-10 w-[20px] rounded-full border border-[#1a2332]/25"
            >
              <motion.div
                animate={{ opacity: [0.2, 0.8, 0.2], y: [0, 12, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="mx-auto mt-1.5 h-2 w-[3px] rounded-full bg-[#1a2332]/55"
              />
            </motion.div>
          </div>
        </motion.div>

        {/* ═══════ SCENE 1 ═══════ */}
        <motion.div className="absolute inset-0 overflow-hidden" style={{ opacity: s1 }}>
          {/* Text */}
          <motion.div
            className={TEXT_BLOCK}
            style={{ opacity: s1b.opacity, y: s1b.y }}
          >
            <p className={EYE}>
              The problem
            </p>
            <h2 className={`${H} xl:whitespace-nowrap`}>
              You See the Business,
            </h2>
            <h2 className={H}>
              Never the Person
            </h2>
            <motion.p
              className={`${P} xl:whitespace-nowrap mt-6`}
              style={{ opacity: s1c.opacity }}
            >
              But who actually does the work?<br />
              <span className="font-semibold text-[#1a2332]">You never get to choose.</span>
            </motion.p>
          </motion.div>
          {/* Illustrations */}
          <motion.div
            className={ILLUS_BLOCK}
            style={{ opacity: s1a.opacity, y: s1a.y }}
          >
            <Image src="/story/scenes/scene1-composed.svg" alt="" width={500} height={600} className={SCENE_IMAGE} />
          </motion.div>
        </motion.div>

        {/* ═══════ SCENE 2 ═══════ */}
        <motion.div className="absolute inset-0 overflow-hidden" style={{ opacity: s2 }}>
          {/* Text */}
          <motion.div
            className={TEXT_BLOCK}
            style={{ opacity: s2b.opacity, y: s2b.y }}
          >
            <p className={EYE}>
              The result
            </p>
            <h2 className={H}>
              Not your person
            </h2>
            <motion.p
              className={`${P} mt-6`}
              style={{ opacity: s2c.opacity }}
            >
              Someone else decides who does the work.<br />
              <span className="font-semibold text-[#1a2332]">You just hope they care as much as you do.</span>
            </motion.p>
          </motion.div>
          {/* Illustration (mirrored) */}
          <motion.div
            className={ILLUS_BLOCK}
            style={{ opacity: s2a.opacity, y: s2a.y }}
          >
            <Image src="/story/scenes/scene2-anxiety.svg" alt="" width={700} height={700} className={`${SCENE_IMAGE} -scale-x-100`} />
          </motion.div>
        </motion.div>

        {/* ═══════ SCENE 3 ═══════ */}
        <motion.div className="absolute inset-0 overflow-hidden" style={{ opacity: s3 }}>
          {/* Text */}
          <motion.div
            className={TEXT_BLOCK}
            style={{ opacity: s3b.opacity, y: s3b.y }}
          >
            <p className={EYE}>
              The difference
            </p>
            <h2 className={H}>
              What if you
            </h2>
            <h2 className={`${H} whitespace-nowrap`}>
              picked the person?
            </h2>
            <motion.p
              className={`${P} xl:whitespace-nowrap mt-6`}
              style={{ opacity: s3b.opacity }}
            >
              Real portfolios. Real work.<br />
              <span className="font-semibold text-[#1a2332]">You choose who you trust.</span>
            </motion.p>
          </motion.div>
          {/* Illustrations */}
          <motion.div
            className={ILLUS_BLOCK}
            style={{ opacity: s3a.opacity, y: s3a.y }}
          >
            <Image src="/story/scenes/scene3-composed.svg" alt="" width={500} height={600} className={`${SCENE_IMAGE} scale-[1.18]`} />
          </motion.div>
        </motion.div>

        {/* ═══════ SCENE 4 ═══════ */}
        <motion.div className="absolute inset-0 overflow-hidden" style={{ opacity: s4 }}>
          {/* Text */}
          <motion.div
            className={TEXT_BLOCK}
            style={{ opacity: s4b.opacity, y: s4b.y }}
          >
            <p className={EYE}>
              No surprises
            </p>
            <h2 className={H}>
              See the work
            </h2>
            <h2 className={H}>
              Know the price
            </h2>
            <motion.p
              className={`${P} xl:whitespace-nowrap mt-6`}
              style={{ opacity: s4b.opacity }}
            >
              Everything you need to decide — <span className="font-semibold text-[#1a2332]">visible before you commit.</span>
            </motion.p>
          </motion.div>
          {/* Illustration (mirrored) */}
          <motion.div
            className={ILLUS_BLOCK}
            style={{ opacity: s4a.opacity, y: s4a.y }}
          >
            <Image src="/story/scenes/scene4-10.svg" alt="" width={700} height={700} className={`${SCENE_IMAGE} -scale-x-100`} />
          </motion.div>
        </motion.div>

        {/* ═══════ SCENE 5 ═══════ */}
        <motion.div className="absolute inset-0 overflow-hidden" style={{ opacity: s5 }}>

          {/* Text */}
          <motion.div className={TEXT_BLOCK}>
            <motion.p
              className="text-[48px] sm:text-[56px] md:text-[64px] xl:text-[80px] leading-none tracking-normal font-semibold z-30"
              style={{
                opacity: s5logoOpacity,
                color: logoColor,
              }}
            >
              {APP_CONFIG.name}
            </motion.p>
            <motion.p
              className={`${P} mt-6`}
              style={{ opacity: s5taglineOpacity }}
            >
              <span className="font-semibold text-[#1a2332]">The person behind the skill.</span>
            </motion.p>
            <motion.div
              className="mt-8 flex flex-col gap-3 sm:flex-row"
              style={{ opacity: s5taglineOpacity }}
            >
              <Link
                href="/browse"
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#1a2332] px-7 text-[14px] font-semibold text-white transition-all hover:bg-[#2a3442] active:scale-[0.98]"
              >
                Find your person
              </Link>
              <Link
                href="/join"
                className="inline-flex h-12 items-center justify-center rounded-full border border-[#1a2332]/20 bg-white px-7 text-[14px] font-semibold text-[#1a2332] transition-all hover:border-[#1a2332]/40 hover:bg-[#1a2332]/[0.03] active:scale-[0.98]"
              >
                Join as a professional
              </Link>
            </motion.div>
          </motion.div>

          {/* Illustration */}
          <motion.div
            className={ILLUS_BLOCK}
            style={{ opacity: s5illus.opacity, y: s5illus.y }}
          >
            <Image src="/story/scenes/scene5-11.svg" alt="" width={700} height={700} className={SCENE_IMAGE} />
          </motion.div>
        </motion.div>

        {/* Skip */}
        <motion.div
          className="absolute right-6 top-6 z-20"
          style={{ opacity: skipOpacity }}
        >
          <button
            onClick={() => {
              if (ref.current) window.scrollTo({ top: ref.current.offsetTop + ref.current.offsetHeight, behavior: "smooth" });
            }}
            className="rounded-full border border-[#ddd] bg-white/70 px-5 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-[#aaa] backdrop-blur-md transition-all hover:border-[#bbb] hover:text-[#777]"
                     >
            Skip
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
