"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { foundation } from "@/content/foundation";
import { BUTTON_ACCENT_SM, FOCUS, PAGE } from "../ui";
import { Logo } from "./Logo";
import { useSite } from "./SiteProvider";

const SECTIONS = [
  { href: "/", label: "Inicio", wideOnly: true },
  { href: "/campana", label: "Campañas" },
  { href: "/transparencia", label: "Transparencia" },
  { href: "/mis-donaciones", label: "Mis donaciones" },
];

/** Sin "display": cada enlace decide si se ve o no en pantallas pequeñas. */
const NAV_LINK = `min-h-11 shrink-0 items-center rounded-full border-2 px-2.5 text-[0.9375rem] font-semibold sm:px-3.5 sm:text-base transition-colors duration-150 ${FOCUS}`;
const NAV_IDLE = "border-transparent hover:border-ink hover:bg-card";
const NAV_CURRENT = "border-ink bg-palette-2";

/** Los enlaces de sección. `current` es la dirección de la página abierta, si ya se conoce. */
function Sections({ current }: { current: string | null }) {
  return (
    <>
      {SECTIONS.map((section) => {
        // Una campaña abierta por su identificador sigue siendo la sección "Campaña".
        const active =
          current === section.href ||
          (section.href !== "/" && current !== null && current.startsWith(`${section.href}/`));
        return (
          <Link
            key={section.href}
            href={section.href}
            aria-current={active ? "page" : undefined}
            // En un teléfono el nombre de la fundación ya lleva al inicio.
            className={`${NAV_LINK} ${section.wideOnly ? "hidden sm:inline-flex" : "inline-flex"} ${active ? NAV_CURRENT : NAV_IDLE}`}
          >
            {section.label}
          </Link>
        );
      })}
    </>
  );
}

/** En las páginas con identificador la dirección solo se conoce al abrirlas: se lee aparte. */
function CurrentSections() {
  return <Sections current={usePathname()} />;
}

/** Verdadero si en este navegador hay una sesión abierta de la fundación. */
function useTeamSession(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/fundacion/sesion", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (alive && body?.signedIn === true) setSignedIn(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return signedIn;
}

/** Encabezado de las páginas públicas: quién es la fundación, a dónde ir y cómo donar. */
export function SiteHeader() {
  const { donate, donateBusy } = useSite();
  const teamSignedIn = useTeamSession();

  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-background">
      <div className={`${PAGE} flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5`}>
        <Link
          href="/"
          className={`group mr-auto inline-flex min-h-11 items-center gap-2.5 rounded-full font-display text-lg font-extrabold tracking-tight ${FOCUS}`}
        >
          <Logo className="size-9 transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110" />
          {foundation.shortName}
        </Link>

        <nav
          aria-label="Secciones"
          className="order-last -mx-1.5 flex w-full gap-0.5 overflow-x-auto [scrollbar-width:none] md:order-none md:mx-0 md:w-auto"
        >
          <Suspense fallback={<Sections current={null} />}>
            <CurrentSections />
          </Suspense>
        </nav>

        {/* Solo quien ya entró como fundación ve el camino de vuelta a su panel. */}
        {teamSignedIn && (
          <Link href="/fundacion" className={`${NAV_LINK} ${NAV_IDLE} hidden border-ink bg-card sm:inline-flex`}>
            Ir al panel
          </Link>
        )}
        <button type="button" onClick={() => donate()} disabled={donateBusy} className={BUTTON_ACCENT_SM}>
          Donar
        </button>
      </div>
    </header>
  );
}
