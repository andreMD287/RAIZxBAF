import type { CSSProperties, ReactNode } from "react";

/**
 * Calcomanía: una etiqueta inclinada con borde y sombra dura. Con `stamp`
 * se estampa al entrar en pantalla (dentro de un <InView>).
 */
export function Sticker({
  children,
  color = "bg-palette-2",
  tilt = -2,
  stamp = true,
  order = 0,
  className = "",
}: {
  children: ReactNode;
  /** Clase de fondo de la paleta. */
  color?: string;
  /** Inclinación en grados. */
  tilt?: number;
  stamp?: boolean;
  /** Posición en la secuencia cuando varias se estampan seguidas. */
  order?: number;
  className?: string;
}) {
  return (
    <span
      className={`sticker ${stamp ? "stamp" : ""} ${color} rounded-xl px-3 py-1 font-display font-bold text-ink ${className}`}
      style={{ "--tilt": `${tilt}deg`, "--i": order } as CSSProperties}
    >
      {children}
    </span>
  );
}
