"use client";

import {
  motion,
  useAnimationControls,
  useReducedMotion,
} from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";

export default function AppTransitionShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const controls = useAnimationControls();
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reduceMotion) return;
    controls.set({ opacity: 0, y: 8, filter: "blur(2px)" });
  }, [controls, pathname, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return;

    const frame = window.requestAnimationFrame(() => {
      controls.start({
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [controls, pathname, reduceMotion]);

  return (
    <motion.div initial={false} animate={reduceMotion ? undefined : controls} className="min-h-full">
      {children}
    </motion.div>
  );
}
