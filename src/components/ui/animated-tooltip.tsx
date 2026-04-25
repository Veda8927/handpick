"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface AnimatedTooltipProps {
  content: string;
  children: React.ReactNode;
  side?: "top" | "bottom";
}

export default function AnimatedTooltip({
  content,
  children,
  side = "top",
}: AnimatedTooltipProps) {
  const [show, setShow] = useState(false);

  const yOffset = side === "top" ? 6 : -6;

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: yOffset, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: yOffset, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            className={`pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a2332] px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg ${
              side === "top" ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            {content}
            <div
              className={`absolute left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#1a2332] ${
                side === "top" ? "top-full -mt-1" : "bottom-full -mb-1"
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
