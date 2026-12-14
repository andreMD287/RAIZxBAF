import Link from "next/link";
import type { CSSProperties } from "react";
import { InView } from "@/components/motion/InView";
import { Marquee } from "@/components/motion/Marquee";
import { RiseText } from "@/components/motion/RiseText";
import { Sticker } from "@/components/motion/Sticker";
import { DonateButton } from "@/components/site/DonateButton";
import { GeneralFundCard } from "@/components/site/GeneralFundCard";
import { HomeCampaign } from "@/components/site/HomeCampaign";
import { ImpactTiers } from "@/components/site/ImpactTiers";
import { FoundationLogo } from "@/components/site/Logo";
import { Sprout } from "@/components/site/Sprout";
import { BUTTON_OUTLINE_LG, H1, H2, LINK, PAGE } from "@/components/ui";
import { ExternalIcon } from "@/components/icons";
import { foundation } from "@/content/foundation";

/** Un color de la paleta por actividad, igual que los tramos del medidor. */
const ACTIVITY_COLORS = [
  "bg-palette-5",
  "bg-palette-2",
  "bg-palette-3",
  "bg-palette-1",
  "bg-palette-4",
];

const TAPE = [
  { text: "Dona sin registrarte", color: "text-palette-2" },
  { text: "Mira a dónde llega", color: "text-palette-1" },
  { text: "Comprueba cada donación", color: "text-palette-5" },
];

const DONATION_STEPS = [
  {
    title: "Conecta tu billetera",
    detail:
      "Donas desde una billetera de Stellar, como Freighter o LOBSTR. No creas una cuenta en este sitio ni dejas datos personales.",
    note: "Sin registro",
    color: "bg-palette-2",
  },
  {
    title: "Elige para qué y cuánto",
    detail:
      "Donas en USDC, un dólar digital. Tu donación llega en segundos a la cuenta de la fundación.",
    note: "Directo a la fundación",
    color: "bg-palette-5",
  },
  {
    title: "Guarda tu comprobante",
    detail:
      "Cada donación queda registrada en la red de Stellar. La encuentras cuando quieras en Mis donaciones.",
    note: "Queda para siempre",
    color: "bg-palette-1",
  },
];

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

function Spark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`mx-6 size-8 shrink-0 sm:mx-10 sm:size-12 ${className}`}>
      <path d="M12 0c1 7 4 10 12 12-8 2-11 5-12 12-1-7-4-10-12-12 8-2 11-5 12-12Z" fill="currentColor" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="flex flex-col gap-20 overflow-x-clip pb-20 sm:gap-28 sm:pb-28">
      {/* ── Entrada ─────────────────────────────────────────── */}
      <section className={`${PAGE} grid items-center gap-12 pt-10 lg:grid-cols-[7fr_5fr] lg:gap-10 lg:pt-16`}>
        <div className="rise-now flex flex-col gap-7">
          <h1 className={`${H1} text-[clamp(2.6rem,6.8vw,5.5rem)]`}>
            <RiseText text={foundation.headline} />
          </h1>
          <p className="rise-block max-w-[52ch] text-lg sm:text-xl" style={delay(520)}>
            {foundation.summary} Aquí puedes donar, ver cuánto ha recibido la fundación y comprobar
            cada movimiento.
          </p>
          <div className="rise-block flex flex-wrap items-center gap-4" style={delay(660)}>
            <DonateButton />
            <Link href="/transparencia" className={BUTTON_OUTLINE_LG}>
              Ver lo que ha recibido
            </Link>
          </div>
        </div>

        <div className="rise-now relative mx-auto w-full max-w-[22rem] lg:max-w-none">
          <div className="rounded-[2.75rem] border-2 border-ink bg-palette-4 px-6 pt-6 shadow-hard-lg">
            <Sprout className="mx-auto block w-full max-w-[21rem]" />
          </div>
          <div style={delay(1500)}>
            <Sticker color="bg-palette-2" tilt={-7} order={0} className="absolute -top-4 -left-3 text-lg sm:text-xl">
              {foundation.years} años sirviendo
            </Sticker>
            <Sticker color="bg-palette-1" tilt={5} order={1} className="absolute top-[38%] -right-4 text-lg sm:-right-6 sm:text-xl">
              {foundation.figures[0].value} niños y niñas
            </Sticker>
            <Sticker color="bg-palette-5" tilt={-4} order={2} className="absolute -bottom-4 left-6 text-lg sm:text-xl">
              {foundation.place}
            </Sticker>
          </div>
        </div>
      </section>

      {/* ── Cinta ───────────────────────────────────────────── */}
      <div className="-mx-4 -rotate-[1.5deg] border-y-2 border-ink bg-ink py-3 sm:py-4">
        <Marquee seconds={30}>
          {TAPE.map((item) => (
            <span key={item.text} className={`flex items-center ${item.color}`}>
              <span className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap sm:text-6xl">
                {item.text}
              </span>
              <Spark className="text-on-ink" />
            </span>
          ))}
        </Marquee>
      </div>

      {/* ── Donar sin destino ───────────────────────────────── */}
      <section className={`${PAGE} flex flex-col gap-8`} aria-labelledby="ayudar-titulo">
        <InView className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <h2 id="ayudar-titulo" className={`${H2} max-w-[14ch]`}>
            <RiseText text="Así puedes ayudar" />
          </h2>
          <p className="rise-block max-w-[40ch] text-lg" style={delay(300)}>
            Sostener la fundación cuesta todos los meses. Dona para que ella lo use donde más se
            necesite; cuando hay una campaña con contrapartida, también puedes sumarte a ella.
          </p>
        </InView>
        <GeneralFundCard />
      </section>

      {/* ── Campaña con contrapartida ───────────────────────── */}
      <section className={PAGE} aria-labelledby="campana-titulo">
        <HomeCampaign />
      </section>

      {/* ── En qué se convierte ─────────────────────────────── */}
      <section className={`${PAGE} flex flex-col gap-8`} aria-labelledby="impacto-titulo">
        <InView className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <h2 id="impacto-titulo" className={`${H2} max-w-[16ch]`}>
            <RiseText text="En qué se convierte tu donación" />
          </h2>
          <p className="rise-block max-w-[38ch] text-lg" style={delay(300)}>
            Tres ejemplos, con las cuentas que hace la fundación en pesos. Puedes donar cualquier
            monto.
          </p>
        </InView>
        <ImpactTiers />
      </section>

      {/* ── Qué hacemos ─────────────────────────────────────── */}
      <section className={`${PAGE} flex flex-col gap-8`} aria-labelledby="hacemos-titulo">
        <InView className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <h2 id="hacemos-titulo" className={`${H2} max-w-[14ch]`}>
            <RiseText text="Qué hacemos con los niños y niñas" />
          </h2>
          <p className="rise-block max-w-[38ch] text-lg" style={delay(300)}>
            Más de 600 niños y niñas han pasado por la fundación. Esto es lo que encuentran
            cada semana.
          </p>
        </InView>
        <ul className="border-t-2 border-ink">
          {foundation.activities.map((activity, index) => (
            <li
              key={activity.title}
              className="group relative isolate overflow-hidden border-b-2 border-ink"
            >
              {/* El color de la actividad sube desde abajo al pasar el cursor. */}
              <span
                aria-hidden="true"
                className={`absolute inset-0 -z-10 origin-bottom scale-y-0 transition-transform duration-300 ease-out group-hover:scale-y-100 ${ACTIVITY_COLORS[index % ACTIVITY_COLORS.length]}`}
              />
              <div className="flex flex-col gap-1 py-5 transition-transform duration-300 ease-out group-hover:translate-x-3 sm:flex-row sm:items-center sm:gap-8 sm:py-6">
                <span
                  aria-hidden="true"
                  className={`hidden size-5 shrink-0 rotate-12 rounded-md border-2 border-ink sm:block ${ACTIVITY_COLORS[index % ACTIVITY_COLORS.length]}`}
                />
                <h3 className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
                  {activity.title}
                </h3>
                <p className="max-w-[34ch] sm:ml-auto sm:text-right sm:text-lg">{activity.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Cómo donar: tres tarjetas que se apilan al bajar ── */}
      <section className={`${PAGE} flex flex-col gap-8`} aria-labelledby="donar-titulo">
        <InView>
          <h2 id="donar-titulo" className={H2}>
            <RiseText text="Cómo donar" />
          </h2>
        </InView>
        <ol className="flex flex-col gap-5">
          {DONATION_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="sticky top-[calc(7.5rem+var(--i)*0.9rem)] md:top-[calc(5.75rem+var(--i)*1.1rem)]"
              style={{ "--i": index } as CSSProperties}
            >
              <article
                className={`grid min-h-64 gap-x-8 gap-y-4 rounded-3xl border-2 border-ink p-6 shadow-hard sm:min-h-72 sm:grid-cols-[auto_1fr_auto] sm:p-10 ${step.color}`}
              >
                <span className="font-display text-7xl leading-[0.8] font-extrabold tracking-[-0.06em] tabular-nums sm:text-9xl">
                  0{index + 1}
                </span>
                <div className="flex flex-col gap-2 sm:pt-2">
                  <h3 className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
                    {step.title}
                  </h3>
                  <p className="max-w-[44ch] sm:text-lg">{step.detail}</p>
                </div>
                <p className="h-fit w-fit rounded-full bg-ink px-3.5 py-1.5 text-sm font-semibold text-on-ink">
                  {step.note}
                </p>
              </article>
            </li>
          ))}
        </ol>
        <p className="text-lg">
          ¿Nunca has usado una billetera?{" "}
          <Link href="/como-donar" className={LINK}>
            Mira el paso a paso
          </Link>
        </p>
      </section>

      {/* ── Para qué sirve ──────────────────────────────────── */}
      <section className={PAGE} aria-labelledby="destino-titulo">
        <InView className="grid gap-10 rounded-[2.5rem] border-2 border-ink bg-card p-6 shadow-hard-lg sm:p-12 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col items-start gap-5">
            <h2 id="destino-titulo" className={H2}>
              <RiseText text="Para qué sirve lo que donas" />
            </h2>
            <p className="max-w-[44ch] text-lg">
              La fundación publica cada donación que recibe. Cualquier persona puede revisarlas,
              una por una, sin pedir permiso.
            </p>
            <Link href="/transparencia" className={BUTTON_OUTLINE_LG}>
              Revisar las donaciones
            </Link>
          </div>
          <ul className="flex flex-col justify-center gap-3">
            {foundation.goals.map((goal, index) => (
              <li
                key={goal}
                className="rise-block flex items-center gap-4 rounded-2xl border-2 border-ink px-4 py-3 text-lg font-semibold"
                style={{ "--i": index, "--delay": "250ms" } as CSSProperties}
              >
                <span
                  aria-hidden="true"
                  className={`size-4 shrink-0 rotate-12 rounded-sm border-2 border-ink ${ACTIVITY_COLORS[index % ACTIVITY_COLORS.length]}`}
                />
                {goal}
              </li>
            ))}
          </ul>
        </InView>
      </section>

      {/* ── Quiénes somos ───────────────────────────────────── */}
      <section className={`${PAGE} flex flex-col gap-8`} aria-labelledby="somos-titulo">
        <InView>
          <h2 id="somos-titulo" className={H2}>
            <RiseText text="Quiénes somos" />
          </h2>
        </InView>
        <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
          <dl className="grid grid-cols-2 gap-4">
            {foundation.figures.map((figure, index) => (
              <div
                key={figure.label}
                className={`flex flex-col justify-between gap-3 rounded-3xl border-2 border-ink p-5 shadow-hard-sm sm:p-6 ${ACTIVITY_COLORS[index % ACTIVITY_COLORS.length]}`}
              >
                <dt className="order-2 font-semibold">{figure.label}</dt>
                <dd className="font-display text-5xl leading-[0.9] font-extrabold tracking-[-0.04em] tabular-nums sm:text-7xl">
                  {figure.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-5 rounded-3xl border-2 border-ink bg-card p-6 shadow-hard sm:p-8">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <FoundationLogo className="w-28 sm:w-32" />
              <p className="min-w-[10ch] flex-1 font-display text-2xl leading-tight font-extrabold tracking-[-0.02em]">
                {foundation.legalName}
              </p>
            </div>
            <dl className="flex flex-col gap-4">
              <div>
                <dt className="text-sm font-semibold text-muted-foreground">NIT</dt>
                <dd className="text-lg tabular-nums">{foundation.nit}, entidad sin ánimo de lucro</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted-foreground">Dirección</dt>
                <dd className="text-lg">{foundation.address}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted-foreground">Teléfono y WhatsApp</dt>
                <dd className="text-lg tabular-nums">
                  <a href={foundation.whatsapp} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {foundation.phone}
                    <ExternalIcon aria-hidden="true" className="size-4" />
                    <span className="sr-only">(abre WhatsApp en otra pestaña)</span>
                  </a>
                </dd>
              </div>
            </dl>
            <a href={foundation.website} target="_blank" rel="noopener noreferrer" className={`${LINK} mt-auto self-start`}>
              Conoce más en el sitio de la fundación
              <ExternalIcon aria-hidden="true" className="size-4" />
              <span className="sr-only">(abre en otra pestaña)</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
