import type { Metadata } from "next";
import Link from "next/link";
import { Sticker } from "@/components/motion/Sticker";
import { DonateButton } from "@/components/site/DonateButton";
import { PageIntro } from "@/components/site/PageIntro";
import { BUTTON_OUTLINE_LG, H2, LINK, PAGE } from "@/components/ui";
import { foundation } from "@/content/foundation";
import { USDC_ISSUER } from "@/lib/stellar/network";

export const metadata: Metadata = {
  title: "Cómo donar",
  description: `Paso a paso para donar a ${foundation.name} con una billetera de Stellar, aunque nunca hayas usado una.`,
};

const WALLETS = [
  {
    name: "Freighter",
    href: "https://www.freighter.app",
    detail: "Se instala en el navegador del computador. Es la más usada en Stellar.",
  },
  {
    name: "LOBSTR",
    href: "https://lobstr.co",
    detail: "Tiene aplicación para el teléfono y extensión para el navegador.",
  },
  {
    name: "xBull",
    href: "https://xbull.app",
    detail: "Funciona en el navegador sin instalar nada, y también como extensión.",
  },
];

const STEP_COLORS = ["bg-palette-2", "bg-palette-5", "bg-palette-4", "bg-palette-1"];

const QUESTIONS = [
  {
    question: "¿Qué es USDC?",
    answer:
      "Es un dólar digital: una moneda que vale siempre un dólar de Estados Unidos y que se envía por internet en segundos. La fundación la recibe directo en su cuenta.",
  },
  {
    question: "¿Tengo que registrarme o dejar mis datos?",
    answer:
      "No. El sitio no pide nombre, correo ni documento. Solo se ve la dirección de la billetera desde la que donas, que es un código y no dice quién eres.",
  },
  {
    question: "¿Cuánto me cuesta donar?",
    answer:
      "El sitio no cobra nada. La red de Stellar cobra una comisión mínima por cada envío, de menos de un centavo, que sale de tu billetera.",
  },
  {
    question: "¿Puedo donar desde el celular?",
    answer:
      "Por ahora funciona mejor desde un computador, con la billetera instalada en el navegador. Estamos probando el recorrido en teléfonos.",
  },
  {
    question: "¿Cómo sé que mi donación llegó?",
    answer:
      "Al terminar ves el comprobante, y queda guardado en Mis donaciones. También aparece en Transparencia, junto con todo lo que ha recibido la fundación.",
  },
];

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <li className="grid gap-x-6 gap-y-3 rounded-3xl border-2 border-ink bg-card p-6 shadow-hard sm:grid-cols-[auto_1fr] sm:p-8">
      <span
        aria-hidden="true"
        className={`flex size-14 items-center justify-center rounded-2xl border-2 border-ink font-display text-3xl font-extrabold tabular-nums ${STEP_COLORS[(number - 1) % STEP_COLORS.length]}`}
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-col gap-3">
        <h3 className="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-3xl">
          {title}
        </h3>
        <div className="flex max-w-[62ch] flex-col gap-3 text-lg">{children}</div>
      </div>
    </li>
  );
}

export default function HowToDonatePage() {
  return (
    <main className={`${PAGE} flex flex-col gap-12 overflow-x-clip py-10 sm:gap-16 sm:py-14`}>
      <PageIntro
        title="Cómo donar, paso a paso"
        sticker={
          <Sticker color="bg-palette-2" tilt={-3} className="text-base sm:text-lg">
            Sin registro
          </Sticker>
        }
      >
        Las donaciones se hacen en USDC, un dólar digital, desde una billetera de Stellar. Si nunca
        has usado una, aquí está todo lo que necesitas. Toma unos diez minutos la primera vez.
      </PageIntro>

      <section className="flex flex-col gap-6" aria-labelledby="pasos-titulo">
        <h2 id="pasos-titulo" className={H2}>
          Los cuatro pasos
        </h2>
        <ol className="flex flex-col gap-5">
          <Step number={1} title="Instala una billetera">
            <p>
              Una billetera es una aplicación donde guardas y envías monedas digitales. Tú eres la
              única persona que la maneja. Sirve cualquiera de estas:
            </p>
            <ul className="flex flex-col gap-2">
              {WALLETS.map((wallet) => (
                <li key={wallet.name} className="rounded-2xl border-2 border-ink px-4 py-3">
                  <a href={wallet.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {wallet.name}
                    <span className="sr-only"> (abre en otra pestaña)</span>
                  </a>
                  <p className="text-base text-muted-foreground">{wallet.detail}</p>
                </li>
              ))}
            </ul>
            <p className="text-base text-muted-foreground">
              Al crearla te muestra unas palabras secretas. Guárdalas en papel: son la única forma
              de recuperar tu billetera, y nadie, tampoco este sitio, te las va a pedir.
            </p>
          </Step>

          <Step number={2} title="Prepara tu billetera para el piloto">
            <p>
              El sitio está en versión piloto: las donaciones se hacen con USDC de prueba, que no
              cuesta nada. Para usarlo, en tu billetera:
            </p>
            <ol className="flex list-decimal flex-col gap-2 pl-6">
              <li>
                Cambia a la red de pruebas. En Freighter está en el menú de redes, con el nombre
                «Test Net».
              </li>
              <li>
                Activa la cuenta. Freighter muestra un botón para recibir saldo de prueba
                («Friendbot»); con eso queda lista.
              </li>
              <li>
                Agrega la moneda USDC. Busca «USDC» en la opción de agregar monedas; si te pide el
                emisor, es este:
                <code className="mt-1 block rounded-xl bg-muted px-3 py-2 font-mono text-sm break-all select-all">
                  {USDC_ISSUER}
                </code>
              </li>
            </ol>
          </Step>

          <Step number={3} title="Consigue USDC de prueba">
            <p>
              Circle, la empresa que emite USDC, lo entrega gratis para pruebas. Entra a{" "}
              <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer" className={LINK}>
                faucet.circle.com
                <span className="sr-only"> (abre en otra pestaña)</span>
              </a>
              , elige USDC y la red «Stellar Testnet», pega la dirección de tu billetera y pide el
              envío. En unos segundos lo ves en tu saldo.
            </p>
          </Step>

          <Step number={4} title="Vuelve y dona">
            <p>
              Oprime «Donar», elige para qué va tu donación y cuánto, conecta tu billetera y
              confirma el envío en ella. La donación llega en segundos a la cuenta de la fundación
              y te queda el comprobante.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <DonateButton />
              <Link href="/mis-donaciones" className={LINK}>
                Ver mis donaciones
              </Link>
            </div>
          </Step>
        </ol>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="dudas-titulo">
        <h2 id="dudas-titulo" className={H2}>
          Dudas frecuentes
        </h2>
        <div className="flex flex-col gap-3">
          {QUESTIONS.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl border-2 border-ink bg-card px-5 open:shadow-hard-sm"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-sm font-display text-xl font-bold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="text-2xl leading-none transition-transform duration-150 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="max-w-[62ch] pb-5 text-lg">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-start gap-4 rounded-[2rem] border-2 border-ink bg-palette-4 p-6 shadow-hard sm:p-10">
        <h2 className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-4xl">
          Cuando termine el piloto
        </h2>
        <p className="max-w-[58ch] text-lg">
          Las donaciones pasarán a hacerse con USDC real, y esta página explicará cómo conseguirlo
          en Colombia. Todo lo demás funciona igual: eliges para qué donas, lo envías desde tu
          billetera y lo ves llegar.
        </p>
        <Link href="/transparencia" className={BUTTON_OUTLINE_LG}>
          Ver lo que ha recibido la fundación
        </Link>
      </section>

      <p className="max-w-[58ch] text-lg">
        ¿Te quedaste en algún paso o prefieres donar de otra forma? Escríbele a la fundación por
        WhatsApp al{" "}
        <a href={foundation.whatsapp} target="_blank" rel="noopener noreferrer" className={LINK}>
          {foundation.phone}
          <span className="sr-only">(abre WhatsApp en otra pestaña)</span>
        </a>
        .
      </p>
    </main>
  );
}
