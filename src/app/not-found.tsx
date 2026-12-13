import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { BUTTON_ACCENT, BUTTON_OUTLINE_LG, FOCUS, H1, LINK, PAGE } from "@/components/ui";
import { foundation } from "@/content/foundation";

export const metadata: Metadata = {
  title: "No encontramos esta página",
};

/** Lo que ve quien llega a una dirección que no existe: dónde está y a dónde puede ir. */
export default function NotFound() {
  return (
    <>
      <header className="border-b-2 border-ink bg-background">
        <div className={`${PAGE} flex min-h-16 items-center`}>
          <Link
            href="/"
            className={`inline-flex min-h-11 items-center gap-2.5 rounded-sm font-display text-xl font-extrabold tracking-tight ${FOCUS}`}
          >
            <Logo className="size-11" />
            {foundation.shortName}
          </Link>
        </div>
      </header>
      <main className={`${PAGE} flex flex-1 flex-col items-start justify-center gap-6 py-16 sm:py-24`}>
        <p className="-rotate-2 rounded-lg border-2 border-ink bg-palette-2 px-3 py-1 font-display text-lg font-bold shadow-hard-sm">
          Error 404
        </p>
        <h1 className={`${H1} max-w-[14ch] text-[clamp(2.75rem,9vw,6.5rem)]`}>
          No encontramos esta página
        </h1>
        <p className="max-w-[52ch] text-lg sm:text-xl">
          Puede que el enlace esté mal escrito o que la página ya no exista. Desde el inicio llegas
          a todo lo demás.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/" className={BUTTON_ACCENT}>
            Ir al inicio
          </Link>
          <Link href="/transparencia" className={BUTTON_OUTLINE_LG}>
            Ver lo que ha recibido la fundación
          </Link>
        </div>
        <Link href="/como-donar" className={LINK}>
          Cómo donar, paso a paso
        </Link>
      </main>
    </>
  );
}
