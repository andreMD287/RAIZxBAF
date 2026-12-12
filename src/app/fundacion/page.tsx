import { connection } from "next/server";
import { Suspense } from "react";
import { FoundationPanel } from "@/components/panel/FoundationPanel";
import { SignIn } from "@/components/panel/SignIn";
import { PAGE } from "@/components/ui";
import { foundationSession } from "@/lib/auth/server";

/** Decide en cada visita si quien llega es la fundación: la sesión vence con la hora. */
async function PanelGate() {
  await connection();
  const session = await foundationSession();
  return session ? <FoundationPanel /> : <SignIn />;
}

/** El panel solo se muestra a la fundación; a los demás se les pide entrar. */
export default function FoundationPage() {
  return (
    <Suspense
      fallback={
        <main className={`${PAGE} py-12 sm:py-20`}>
          <div role="status" className="h-72 animate-pulse rounded-3xl bg-muted">
            <span className="sr-only">Abriendo el panel…</span>
          </div>
        </main>
      }
    >
      <PanelGate />
    </Suspense>
  );
}
