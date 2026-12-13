import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PANEL_HEADER_LINK, PANEL_PAGE, PanelHeader } from "@/components/panel/PanelHeader";
import { PanelShell } from "@/components/panel/PanelShell";
import { SignIn } from "@/components/panel/SignIn";
import { foundation } from "@/content/foundation";
import { foundationSession, serverKeyConfigured } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: `Panel de ${foundation.name}`,
  description: "Donaciones recibidas, necesidades y campañas de la fundación.",
  robots: { index: false },
};

/**
 * Decide en cada visita si quien llega es la fundación: la sesión vence con la
 * hora. Vale para todas las secciones del panel, que solo se muestran adentro.
 */
async function PanelGate({ children }: { children: React.ReactNode }) {
  await connection();
  if (await foundationSession().catch(() => null)) {
    return <PanelShell>{children}</PanelShell>;
  }
  return (
    <>
      <PanelHeader>
        <Link href="/" className={PANEL_HEADER_LINK}>
          Volver al sitio
        </Link>
      </PanelHeader>
      <SignIn available={serverKeyConfigured()} />
    </>
  );
}

/** El panel tiene su propio encabezado y menú: aquí trabaja la fundación, no el público. */
export default function FoundationLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <>
          <PanelHeader />
          <div className={`${PANEL_PAGE} py-12`}>
            <div role="status" className="h-72 animate-pulse rounded-3xl bg-muted">
              <span className="sr-only">Abriendo el panel…</span>
            </div>
          </div>
        </>
      }
    >
      <PanelGate>{children}</PanelGate>
    </Suspense>
  );
}
