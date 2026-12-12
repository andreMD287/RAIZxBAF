import Link from "next/link";
import { DonateButton } from "@/components/site/DonateButton";
import { HomeCampaign } from "@/components/site/HomeCampaign";
import { BUTTON_OUTLINE, LINK, PAGE } from "@/components/ui";
import { foundation } from "@/content/foundation";

/** Un color de la paleta por actividad, igual que los tramos del medidor. */
const ACTIVITY_COLORS = [
  "bg-palette-5",
  "bg-palette-2",
  "bg-palette-3",
  "bg-palette-1",
  "bg-palette-4",
];

const DONATION_STEPS = [
  {
    title: "Conecta tu billetera",
    detail:
      "Sirve Freighter o cualquier billetera de Stellar. No creas una cuenta ni dejas datos personales.",
  },
  {
    title: "Elige cuánto donar",
    detail:
      "Donas en USDC, una moneda digital que vale un dólar. El dinero llega directo a la cuenta de la fundación, sin intermediarios.",
  },
  {
    title: "Guarda tu comprobante",
    detail:
      "Cada donación queda registrada en la red de Stellar. La encuentras cuando quieras en Mis donaciones.",
  },
];

const H2 = "font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl";

export default function Home() {
  return (
    <main className="flex flex-col gap-16 py-10 sm:gap-24 sm:py-16">
      <section className={`${PAGE} flex flex-col gap-6 sm:gap-8`}>
        <p className="w-fit rounded-full bg-palette-4 px-3.5 py-1 font-medium">
          {foundation.place}, desde {foundation.since}
        </p>
        <h1 className="max-w-[20ch] font-display text-5xl leading-[0.98] font-semibold tracking-tight text-balance sm:text-7xl">
          {foundation.headline}
        </h1>
        <p className="max-w-[58ch] text-lg text-muted-foreground sm:text-xl">
          {foundation.summary} Aquí puedes donar, ver cuánto ha recibido la fundación y comprobar
          cada movimiento.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <DonateButton />
          <Link href="/transparencia" className={`${BUTTON_OUTLINE} min-h-12 px-6`}>
            Ver lo que ha recibido
          </Link>
        </div>
      </section>

      <section className={PAGE} aria-labelledby="campana-titulo">
        <HomeCampaign />
      </section>

      <section className={`${PAGE} grid gap-8 lg:grid-cols-[4fr_7fr] lg:gap-14`} aria-labelledby="hacemos-titulo">
        <div className="flex flex-col gap-3">
          <h2 id="hacemos-titulo" className={H2}>
            Qué hacemos con los niños y niñas
          </h2>
          <p className="max-w-[44ch] text-lg text-muted-foreground">
            {foundation.children} niños y niñas pasan sus días con nosotros. Esto es lo que
            encuentran.
          </p>
        </div>
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {foundation.activities.map((activity, index) => (
            <li key={activity.title} className="flex gap-4 py-4 sm:gap-5 sm:py-5">
              <span
                aria-hidden="true"
                className={`mt-1 h-12 w-3 shrink-0 rounded-full ${ACTIVITY_COLORS[index % ACTIVITY_COLORS.length]}`}
              />
              <div className="flex flex-col gap-0.5">
                <h3 className="font-display text-xl font-semibold sm:text-2xl">{activity.title}</h3>
                <p className="max-w-[56ch] text-muted-foreground">{activity.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${PAGE} flex flex-col gap-8`} aria-labelledby="donar-titulo">
        <h2 id="donar-titulo" className={H2}>
          Cómo donar
        </h2>
        <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
          {DONATION_STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-3 border-t-2 border-ink pt-4">
              <span className="font-display text-5xl leading-none font-semibold text-primary tabular-nums">
                {index + 1}
              </span>
              <h3 className="font-display text-xl font-semibold sm:text-2xl">{step.title}</h3>
              <p className="max-w-[40ch] text-muted-foreground">{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={PAGE} aria-labelledby="destino-titulo">
        <div className="grid gap-8 rounded-3xl bg-muted p-6 sm:p-10 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-3">
            <h2 id="destino-titulo" className={H2}>
              Para qué sirve lo que donas
            </h2>
            <p className="max-w-[46ch] text-lg text-muted-foreground">
              La fundación publica cada donación que recibe. Cualquier persona puede revisar las
              donaciones, una por una, sin pedir permiso.
            </p>
            <Link href="/transparencia" className={`${LINK} mt-1 w-fit text-lg`}>
              Revisar las donaciones recibidas
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {foundation.goals.map((goal) => (
              <li key={goal} className="flex items-start gap-3 text-lg">
                <span aria-hidden="true" className="mt-2.5 size-2.5 shrink-0 rounded-full bg-primary" />
                {goal}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
