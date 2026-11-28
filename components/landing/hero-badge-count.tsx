"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

export function HeroBadgeCount({ target }: { target: number }) {
  const prefersReduced = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (prefersReduced || target <= 0) return;

    let frame = 0;
    const duration = 600;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, prefersReduced]);

  return <span>{prefersReduced ? target : value}</span>;
}
