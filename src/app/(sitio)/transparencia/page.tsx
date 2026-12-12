import type { Metadata } from "next";
import { Transparency } from "@/components/income/Transparency";
import { PAGE } from "@/components/ui";
import { foundation } from "@/content/foundation";

export const metadata: Metadata = {
  title: `Transparencia de ${foundation.name}`,
  description: "Todas las donaciones que ha recibido la fundación, con su comprobante público.",
};

export default function TransparencyPage() {
  return (
    <main className={`${PAGE} flex flex-col gap-8 py-10 sm:gap-12 sm:py-16`}>
      <header className="flex flex-col gap-4">
        <h1 className="max-w-[18ch] font-display text-5xl leading-[0.98] font-semibold tracking-tight text-balance sm:text-6xl">
          Todo lo que ha recibido la fundación
        </h1>
        <p className="max-w-[60ch] text-lg text-muted-foreground sm:text-xl">
          Estas cifras no las escribe nadie: se leen de la cuenta de la fundación en la red de
          Stellar cada vez que abres la página.
        </p>
      </header>
      <Transparency />
    </main>
  );
}
