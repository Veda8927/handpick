"use client";

import { motion, useReducedMotion, type Transition } from "framer-motion";
import { useMemo } from "react";

type SplitType = "chars" | "words";

interface SplitTextProps {
  text: string;
  className?: string;
  /** Milliseconds between each char/word */
  delay?: number;
  /** Animation duration in seconds */
  duration?: number;
  /** Easing curve — defaults to power3.out equivalent */
  ease?: Transition["ease"];
  splitType?: SplitType;
  from?: { opacity?: number; y?: number };
  to?: { opacity?: number; y?: number };
  /** Gate the animation — when false, segments stay in their `from` state */
  start?: boolean;
  onAnimationComplete?: () => void;
  ariaLabel?: string;
}

const DEFAULT_FROM = { opacity: 0, y: 40 };
const DEFAULT_TO = { opacity: 1, y: 0 };

export default function SplitText({
  text,
  className = "",
  delay = 50,
  duration = 1.25,
  ease = [0.16, 1, 0.3, 1],
  splitType = "chars",
  from = DEFAULT_FROM,
  to = DEFAULT_TO,
  start = true,
  onAnimationComplete,
  ariaLabel,
}: SplitTextProps) {
  const shouldReduceMotion = useReducedMotion();

  const segments = useMemo(
    () => (splitType === "words" ? text.split(/(\s+)/) : text.split("")),
    [text, splitType],
  );

  const lastAnimatedIndex = useMemo(() => {
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      if (segments[i].trim() !== "") return i;
    }
    return segments.length - 1;
  }, [segments]);

  return (
    <span className={`inline-block ${className}`} aria-label={ariaLabel ?? text}>
      {segments.map((segment, index) => {
        const isWhitespace = segment.trim() === "";

        if (isWhitespace) {
          return (
            <span key={`ws-${index}`} aria-hidden="true" style={{ whiteSpace: "pre" }}>
              {segment}
            </span>
          );
        }

        const staggerDelay = shouldReduceMotion ? 0 : (index * delay) / 1000;
        const effectiveDuration = shouldReduceMotion ? 0 : duration;

        return (
          <motion.span
            key={`${segment}-${index}`}
            aria-hidden="true"
            initial={from}
            animate={start ? to : from}
            transition={{
              duration: effectiveDuration,
              delay: staggerDelay,
              ease,
            }}
            onAnimationComplete={
              index === lastAnimatedIndex ? onAnimationComplete : undefined
            }
            style={{ display: "inline-block", willChange: "transform, opacity" }}
          >
            {segment}
          </motion.span>
        );
      })}
    </span>
  );
}
