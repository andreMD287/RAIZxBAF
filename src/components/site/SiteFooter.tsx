import Link from "next/link";
import { foundation } from "@/content/foundation";
import { Marquee } from "../motion/Marquee";
import { FOCUS, PAGE } from "../ui";
import { Logo } from "./Logo";

const FOOTER_LINK = `inline-flex min-h-11 items-center rounded-sm font-semibold text-on-ink underline decoration-palette-1 decoration-2 underline-offset-4 transition-colors duration-150 hover:text-palette-2 ${FOCUS} focus-visible:outline-palette-2`;

const WORD_COLORS = ["text-palette-1", "text-palette-2", "text-palette-5", "text-palette-3"];

/** Pie de las páginas públicas: de dónde salen los datos y, en pequeño, la entrada del equipo. */
export function SiteFooter() {
  return (
    <footer className="mt-auto overflow-x-clip border-t-2 border-ink bg-ink text-on-ink">
      <div className={`${PAGE} flex flex-col gap-8 py-10 sm:flex-row sm:justify-between sm:gap-10 sm:py-14`}>
        <div className="flex max-w-[52ch] flex-col gap-3">
          <p className="flex items-center gap-3 font-display text-2xl font-extrabold tracking-tight">
            <Logo className="size-10" tone="light" />
            {foundation.name}
          </p>
          <p className="text-on-ink-muted">
            Los montos de este sitio se leen de la red de Stellar y cada comprobante abre la
            transacción en un explorador público.
          </p>
          <address className="text-on-ink-muted not-italic">
            {foundation.address}
            <br />
            <a href={foundation.whatsapp} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
              WhatsApp {foundation.phone}
            </a>
          </address>
        </div>
        <nav aria-label="Enlaces del pie" className="flex flex-col items-start">
          <Link href="/campana" className={FOOTER_LINK}>
            Campañas
          </Link>
          <Link href="/como-donar" className={FOOTER_LINK}>
            Cómo donar
          </Link>
          <Link href="/transparencia" className={FOOTER_LINK}>
            Transparencia
          </Link>
          <Link href="/mis-donaciones" className={FOOTER_LINK}>
            Mis donaciones
          </Link>
        </nav>
      </div>

      {/* La entrada del equipo va aparte y en pequeño: quien dona no la necesita. */}
      <div className={`${PAGE} flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t-2 border-on-ink/15 py-3 text-sm text-on-ink-muted`}>
        <p>
          {foundation.legalName}. NIT {foundation.nit}, entidad sin ánimo de lucro.
        </p>
        <Link
          href="/fundacion"
          className={`inline-flex min-h-11 items-center rounded-sm underline decoration-on-ink/30 underline-offset-4 transition-colors duration-150 hover:text-on-ink ${FOCUS} focus-visible:outline-palette-2`}
        >
          Acceso del equipo
        </Link>
      </div>

      {/* El nombre de la fundación, enorme, corriendo al fondo de la página. */}
      <Marquee seconds={28} className="border-t-2 border-on-ink/15 py-2" >
        {WORD_COLORS.map((color) => (
          <span
            key={color}
            aria-hidden="true"
            className={`px-6 font-display text-[clamp(4rem,14vw,11rem)] leading-none font-extrabold tracking-[-0.04em] whitespace-nowrap ${color}`}
          >
            {foundation.shortName}
          </span>
        ))}
      </Marquee>
    </footer>
  );
}
