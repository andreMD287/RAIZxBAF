import Link from "next/link";
import { foundation } from "@/content/foundation";
import { LINK, PAGE } from "../ui";

/** Pie de las páginas públicas: de dónde salen los datos y la entrada de la fundación. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-muted/60">
      <div className={`${PAGE} flex flex-col gap-5 py-8 sm:flex-row sm:justify-between sm:gap-10`}>
        <div className="flex max-w-[52ch] flex-col gap-2">
          <p className="font-display text-lg font-semibold">{foundation.name}</p>
          <p className="text-muted-foreground">
            {foundation.place}. Los montos de este sitio se leen de la red de Stellar y cada
            comprobante abre la transacción en un explorador público.
          </p>
          <p className="w-fit rounded-full bg-palette-2 px-3 py-1 text-sm font-medium">
            Red de pruebas de Stellar: no es dinero real
          </p>
        </div>
        <nav aria-label="Enlaces del pie" className="flex flex-col items-start gap-2">
          <Link href="/campana" className={LINK}>
            Campaña activa
          </Link>
          <Link href="/transparencia" className={LINK}>
            Transparencia
          </Link>
          <Link href="/mis-donaciones" className={LINK}>
            Mis donaciones
          </Link>
          <Link href="/fundacion" className={LINK}>
            Soy la fundación
          </Link>
        </nav>
      </div>
    </footer>
  );
}
