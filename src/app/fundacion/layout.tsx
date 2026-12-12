import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { FOCUS, PAGE } from "@/components/ui";
import { foundation } from "@/content/foundation";

export const metadata: Metadata = {
  title: `Panel de ${foundation.name}`,
  description: "Donaciones recibidas y campañas de la fundación.",
  robots: { index: false },
};

/** El panel tiene su propio encabezado: aquí trabaja la fundación, no el público. */
export default function FoundationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className={`${PAGE} flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5`}>
          <Link
            href="/fundacion"
            className={`mr-auto inline-flex min-h-11 items-center gap-2.5 rounded-full font-display text-lg font-semibold ${FOCUS}`}
          >
            <Logo />
            {foundation.shortName}
            <span className="rounded-full bg-palette-3 px-2.5 py-0.5 font-sans text-sm font-medium">
              Panel
            </span>
          </Link>
          <Link
            href="/"
            className={`inline-flex min-h-11 items-center rounded-full px-3.5 font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted ${FOCUS}`}
          >
            Ver el sitio público
          </Link>
        </div>
      </header>
      {children}
    </>
  );
}
