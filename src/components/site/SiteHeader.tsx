"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { foundation } from "@/content/foundation";
import { BUTTON_ACCENT, FOCUS, PAGE } from "../ui";
import { Logo } from "./Logo";
import { useSite } from "./SiteProvider";

const SECTIONS = [
  { href: "/", label: "Inicio", wideOnly: true },
  { href: "/campana", label: "Campaña" },
  { href: "/transparencia", label: "Transparencia" },
  { href: "/mis-donaciones", label: "Mis donaciones" },
];

/** Sin "display": cada enlace decide si se ve o no en pantallas pequeñas. */
const NAV_LINK = `min-h-11 shrink-0 items-center rounded-full px-2.5 text-[0.9375rem] font-medium sm:px-3.5 sm:text-base transition-colors duration-150 hover:bg-muted ${FOCUS}`;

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
          <Logo />
          {foundation.shortName}
        </Link>

        <nav
          aria-label="Secciones"
          className="order-last -mx-1.5 flex w-full gap-0.5 overflow-x-auto [scrollbar-width:none] md:order-none md:mx-0 md:w-auto"
        >
          {SECTIONS.map((section) => {
            const current = pathname === section.href;
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={current ? "page" : undefined}
                // En un teléfono el nombre de la fundación ya lleva al inicio.
                className={`${NAV_LINK} ${section.wideOnly ? "hidden sm:inline-flex" : "inline-flex"} ${current ? "bg-muted text-foreground" : "text-muted-foreground"}`}
              >
                {section.label}
              </Link>
            );
          })}
        </nav>

        <Link href="/fundacion" className={`${NAV_LINK} hidden text-muted-foreground lg:inline-flex`}>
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
