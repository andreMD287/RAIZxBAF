import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PANEL_HEADER_LINK, PANEL_PAGE, PanelHeader } from "@/components/panel/PanelHeader";
import { PanelShell } from "@/components/panel/PanelShell";
import { SignIn } from "@/components/panel/SignIn";
import { foundation } from "@/content/foundation";
import { foundationSession, serverKeyConfigured } from "@/lib/auth/server";
import { readCampaignConfig } from "@/lib/campaign/config";

export const metadata: Metadata = {
  title: `Panel de ${foundation.name}`,
  description: "Donaciones recibidas, necesidades y campañas de la fundación.",
  robots: { index: false },
};

/** La dirección de la fundación es pública: se muestra en la entrada para saber con cuál billetera firmar. */
async function foundationAddress(): Promise<string | null> {
  try {
    return (await readCampaignConfig()).foundationAddress;
  } catch {
    return null;
  }
}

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
      <SignIn foundationAddress={await foundationAddress()} ready={serverKeyConfigured()} />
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
