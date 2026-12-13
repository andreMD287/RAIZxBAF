import Link from "next/link";
import { foundation } from "@/content/foundation";
import { Logo } from "../site/Logo";
import { FOCUS } from "../ui";

/** Ancho del panel: más amplio que el sitio, porque aquí se trabaja con tablas y cifras. */
export const PANEL_PAGE = "mx-auto w-full max-w-7xl px-4 sm:px-6";

export const PANEL_HEADER_LINK = `inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-transparent px-3.5 font-semibold transition-colors duration-150 hover:border-ink hover:bg-card ${FOCUS}`;

/**
 * Encabezado del panel. A la derecha van las acciones de quien esté viéndolo.
 * Arriba lleva la misma marca de piloto del sitio público, para que nadie lea
 * los montos del panel como dinero real.
 */
export function PanelHeader({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <div className="border-b-2 border-ink bg-ink text-on-ink">
        <p className={`${PANEL_PAGE} py-1.5 text-center text-sm`}>
          <span className="font-semibold text-palette-2">Versión piloto:</span> los montos son USDC
          de prueba.
        </p>
      </div>
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-background">
        <div className={`${PANEL_PAGE} flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5`}>
          <Link
            href="/fundacion"
            className={`mr-auto inline-flex min-h-11 items-center gap-2.5 rounded-full font-display text-lg font-extrabold tracking-tight ${FOCUS}`}
          >
            <Logo className="size-11" />
            {foundation.shortName}
            <span className="-rotate-3 rounded-lg border-2 border-ink bg-palette-3 px-2 py-0.5 font-sans text-sm font-bold tracking-normal shadow-hard-sm">
              Panel
            </span>
          </Link>
          {children}
        </div>
      </header>
    </>
  );
}
