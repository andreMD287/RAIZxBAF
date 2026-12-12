"use client";

import { useInView } from "motion/react";
import { useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Marca su contenido con data-in="true" la primera vez que entra en pantalla.
 * Las animaciones viven en globals.css y se disparan con esa marca, así que
 * ningún componente necesita saber cómo se anima: solo dice qué es
 * (una calcomanía, un texto que sube) con una clase.
 */
export function InView({
  as: Tag = "div",
  className,
  style,
  children,
  amount = 0.35,
}: {
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Qué parte debe verse para considerarlo en pantalla, de 0 a 1. */
  amount?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount });
  return (
    <Tag ref={ref} data-in={inView ? "true" : "false"} className={className} style={style}>
      {children}
    </Tag>
  );
}
