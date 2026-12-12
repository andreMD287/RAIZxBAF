"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { foundation } from "@/content/foundation";
import { BUTTON_ACCENT, FOCUS, PAGE } from "../ui";
import { useSite } from "./SiteProvider";

const SECTIONS = [
  { href: "/", label: "Inicio" },
  { href: "/campana", label: "Campaña" },
  { href: "/transparencia", label: "Transparencia" },
  { href: "/mis-donaciones", label: "Mis donaciones" },
];

const NAV_LINK = `inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 font-medium transition-colors duration-150 hover:bg-muted ${FOCUS}`;

/** Encabezado de las páginas públicas: quién es la fundación, a dónde ir y cómo donar. */
export function SiteHeader() {
  const pathname = usePathname();
  const { donate, donateBusy, state } = useSite();
  const open = state.kind === "ready" && state.campaign.status === "open";

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className={`${PAGE} flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5`}>
        <Link
          href="/"
          className={`mr-auto inline-flex min-h-11 items-center gap-2.5 rounded-full font-display text-lg font-semibold ${FOCUS}`}
        >
          <Seed />
          {foundation.shortName}
        </Link>

        <nav
          aria-label="Secciones"
          className="order-last -mx-1.5 flex w-full gap-0.5 overflow-x-auto md:order-none md:mx-0 md:w-auto"
        >
          {SECTIONS.map((section) => {
            const current = pathname === section.href;
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={current ? "page" : undefined}
                className={`${NAV_LINK} ${current ? "bg-muted text-foreground" : "text-muted-foreground"}`}
              >
                {section.label}
              </Link>
            );
          })}
        </nav>

        <Link href="/fundacion" className={`${NAV_LINK} hidden text-muted-foreground sm:inline-flex`}>
          Soy la fundación
        </Link>
        {open && (
          <button
            type="button"
            onClick={donate}
            disabled={donateBusy}
            className={`${BUTTON_ACCENT} min-h-11 px-6 text-base`}
          >
            Donar
          </button>
        )}
      </div>
    </header>
  );
}

/** Marca de la fundación: una semilla que brota, con los colores de la paleta. */
function Seed() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
      <circle cx="16" cy="16" r="16" className="fill-ink" />
      <path d="M16 25V13" className="stroke-palette-4" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 16c-5.2 0-7.5-2.6-7.5-6.4 4.6 0 7.5 2 7.5 6.4Z" className="fill-palette-5" />
      <path d="M16 13.4c0-4.2 2.6-6.4 7-6.4 0 4-2.2 6.4-7 6.4Z" className="fill-palette-1" />
    </svg>
  );
}
