"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** La entrada más larga (las calcomanías del inicio) termina antes de esto. */
const SETTLE_AFTER_MS = 3200;

/**
 * Deja quieto lo que entra animado al abrir una página. La entrada es solo
 * CSS; esto no la arranca ni la cambia: cuando ya debió terminar, marca cada
 * bloque como asentado para que ningún texto se quede a medio camino si el
 * navegador dejó una animación colgada.
 */
export function SettleEntrance() {
  const pathname = usePathname();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const block of document.querySelectorAll(".rise-now:not([data-settled])")) {
        block.setAttribute("data-settled", "");
      }
    }, SETTLE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
