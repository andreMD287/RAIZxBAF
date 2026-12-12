import type { CSSProperties, ReactNode } from "react";

/**
 * Cinta que corre sin fin. El contenido se repite dos veces para que el final
 * empate con el principio; la segunda copia se oculta a los lectores de pantalla.
 */
export function Marquee({
  children,
  seconds = 36,
  className = "",
}: {
  children: ReactNode;
  /** Cuánto tarda una vuelta completa. */
  seconds?: number;
  className?: string;
}) {
  return (
    <div className={`marquee overflow-hidden ${className}`}>
      <div className="marquee-track" style={{ "--marquee-duration": `${seconds}s` } as CSSProperties}>
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
