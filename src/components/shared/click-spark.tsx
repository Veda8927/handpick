"use client";

import { useEffect } from "react";

/**
 * ClickSpark — global radial burst animation that fires at the cursor
 * position on every left-click. Purely decorative; mounts at the root,
 * delegates a single document listener, and spawns short-lived DOM
 * sparks via a CSS keyframe (see globals.css → `handpick-spark-burst`).
 *
 * Respects `prefers-reduced-motion` — the CSS hides `.handpick-spark`
 * in that case, and we also skip spawning entirely.
 */
export default function ClickSpark() {
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const handleClick = (e: MouseEvent) => {
      if (e.button !== 0) return; // left-click only
      spawnBurst(e.clientX, e.clientY);
    };

    document.addEventListener("click", handleClick, { passive: true });
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}

function spawnBurst(x: number, y: number) {
  const container = document.createElement("div");
  container.setAttribute("aria-hidden", "true");
  container.style.cssText = [
    "position:fixed",
    `left:${x}px`,
    `top:${y}px`,
    "width:0",
    "height:0",
    "pointer-events:none",
    "z-index:9999",
  ].join(";");

  const count = 9;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "handpick-spark";

    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
    const distance = 22 + Math.random() * 14;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;

    spark.style.setProperty("--dx", `${dx.toFixed(1)}px`);
    spark.style.setProperty("--dy", `${dy.toFixed(1)}px`);
    // Slight per-spark delay for a more organic feel
    spark.style.animationDelay = `${(Math.random() * 40).toFixed(0)}ms`;
    container.appendChild(spark);
  }

  document.body.appendChild(container);
  // Remove once all sparks have finished (0.6s anim + max 40ms delay)
  window.setTimeout(() => container.remove(), 750);
}
