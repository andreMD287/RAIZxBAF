import type { Metadata } from "next";
import { Transparency } from "@/components/income/Transparency";
import { Sticker } from "@/components/motion/Sticker";
import { PageIntro } from "@/components/site/PageIntro";
import { PAGE } from "@/components/ui";
import { foundation } from "@/content/foundation";

export const metadata: Metadata = {
  title: `Transparencia de ${foundation.name}`,
  description: "Todas las donaciones que ha recibido la fundación, con su comprobante público.",
};

export default function TransparencyPage() {
  return (
    <main className={`${PAGE} flex flex-col gap-10 overflow-x-clip py-10 sm:gap-14 sm:py-14`}>
      <PageIntro
        title="Todo lo que ha recibido la fundación"
        sticker={
          <Sticker color="bg-palette-5" tilt={-3} className="text-base sm:text-lg">
            Cuentas abiertas
          </Sticker>
        }
      >
        Estas cifras no las escribe nadie: se leen de la cuenta de la fundación en la red de
        Stellar cada vez que abres la página.
      </PageIntro>
      <Transparency />
    </main>
  );
}
