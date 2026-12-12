"use client";

import { motion, useScroll, useSpring } from "motion/react";

const COLORS = ["bg-palette-1", "bg-palette-2", "bg-palette-3", "bg-palette-4", "bg-palette-5"];

/** Barra fina arriba que se llena con los cinco colores a medida que se baja por la página. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="scroll-progress pointer-events-none fixed inset-x-0 top-0 z-50 flex h-1.5"
    >
      {COLORS.map((color) => (
        <span key={color} className={`h-full flex-1 ${color}`} />
      ))}
    </motion.div>
  );
}
