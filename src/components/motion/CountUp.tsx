"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/campaign/format";

const DURATION_MS = 900;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Una cifra que cuenta hasta su valor la primera vez que se ve, y que vuelve
 * a contar desde donde estaba cuando el valor cambia (llega una donación).
 */
export function CountUp({ value, format = money }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);

  useEffect(() => {
    if (!inView) return;
    const from = shownRef.current;
    if (reduced || from === value) {
      shownRef.current = value;
      const settle = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(settle);
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      const next = from + (value - from) * easeOut(progress);
      shownRef.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [inView, value, reduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {/* El valor real queda para lectores de pantalla; el que cuenta es decorativo. */}
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true">{format(Math.round(shown * 100) / 100)}</span>
    </span>
  );
}
