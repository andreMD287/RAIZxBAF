"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { panelTodos } from "@/lib/panel/overview";
import { BUTTON_INK, FOCUS } from "../ui";
import { PanelContext } from "./PanelContext";
import { PANEL_HEADER_LINK, PANEL_PAGE, PanelHeader } from "./PanelHeader";
import { usePanel } from "./usePanel";

const SECTIONS = [
  { href: "/fundacion", label: "Resumen" },
  { href: "/fundacion/ingresos", label: "Ingresos" },
  { href: "/fundacion/necesidades", label: "Necesidades" },
  { href: "/fundacion/campanas", label: "Campañas" },
];

const NAV_LINK = `flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-full border-2 px-4 font-semibold transition-colors duration-150 ${FOCUS}`;

/**
 * El tablero de la fundación: su encabezado, el menú de secciones y la sección
 * abierta. Lee los datos una vez y los comparte, así cambiar de sección no espera.
 */
export function PanelShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { state, refresh } = usePanel();

  // Si la sesión vence con el panel abierto, se vuelve a la entrada.
  useEffect(() => {
    if (state.kind === "signed_out") router.refresh();
  }, [state.kind, router]);

  async function signOut() {
    await fetch("/api/fundacion/sesion", { method: "DELETE" });
    router.refresh();
  }

  const view = state.kind === "ready" ? state.view : null;
  const data = useMemo(() => (view ? { view, refresh } : null), [view, refresh]);
  const pending = view ? panelTodos(view).length : 0;

  return (
    <>
      <PanelHeader>
        <Link href="/" className={PANEL_HEADER_LINK}>
          Ver el sitio
        </Link>
        <button type="button" onClick={signOut} className={PANEL_HEADER_LINK}>
          Cerrar sesión
        </button>
      </PanelHeader>

      <div className={`${PANEL_PAGE} grid gap-x-10 lg:grid-cols-[13rem_minmax(0,1fr)]`}>
        <nav
          aria-label="Secciones del panel"
          className="-mx-4 flex gap-1.5 overflow-x-auto border-b-2 border-ink px-4 py-2.5 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:sticky lg:top-[4.25rem] lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:border-b-0 lg:px-0 lg:py-10"
        >
          {SECTIONS.map((section) => {
            const active = pathname === section.href;
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={`${NAV_LINK} ${active ? "border-ink bg-palette-2 shadow-hard-sm" : "border-transparent hover:border-ink hover:bg-card"}`}
              >
                {section.label}
                {section.href === "/fundacion" && pending > 0 && (
                  <span className="flex min-w-6 items-center justify-center rounded-full border-2 border-ink bg-accent px-1.5 text-sm font-bold tabular-nums">
                    <span className="sr-only">Pendientes: </span>
                    {pending}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <main className="flex min-w-0 flex-col gap-10 py-8 sm:gap-12 lg:py-10">
          {state.kind === "error" ? (
            <div className="flex flex-col items-start gap-4">
              <p role="alert" className="font-display text-xl font-semibold text-destructive">
                {state.message}
              </p>
              <button type="button" onClick={refresh} className={BUTTON_INK}>
                Volver a intentar
              </button>
            </div>
          ) : data ? (
            <PanelContext value={data}>{children}</PanelContext>
          ) : (
            <>
              <p role="status" className="font-display text-xl font-bold">
                Leyendo la cuenta de la fundación en la red…
              </p>
              <div aria-hidden="true" className="h-96 animate-pulse rounded-[2rem] border-2 border-ink/20 bg-muted" />
            </>
          )}
        </main>
      </div>
    </>
  );
}
