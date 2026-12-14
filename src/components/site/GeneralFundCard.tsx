"use client";

import { CountUp } from "../motion/CountUp";
import { InView } from "../motion/InView";
import { BUTTON_INK } from "../ui";
import type { GeneralFund } from "@/lib/needs/types";
import { useSite } from "./SiteProvider";

function monthName(): string {
  return new Date().toLocaleString("es-CO", { month: "long", timeZone: "America/Bogota" });
}

/**
 * Lo recibido este mes. Solo se dibuja con el dato ya leído de la red, así el
 * nombre del mes se calcula en el navegador de quien mira y no al armar la página.
 */
function FundAmount({ fund }: { fund: GeneralFund }) {
  const month = monthName();
  return (
    <p className="flex flex-col">
      <span className="font-display text-6xl leading-[0.9] font-extrabold tracking-[-0.04em]">
        <CountUp value={fund.raisedThisMonth} />
        <span className="ml-1.5 text-xl font-bold tracking-normal">USDC</span>
      </span>
      <span className="mt-1.5 font-semibold">
        {fund.raisedThisMonth > 0
          ? `recibidos en ${month}`
          : `en ${month}: sé la primera persona en ayudar`}
      </span>
    </p>
  );
}

/**
 * La forma de donar de siempre: sin destino, para que la fundación lo use en
 * lo más urgente. Muestra lo recibido este mes y el botón para donar. En qué
 * lo gasta la fundación no se detalla aquí: eso lo lleva ella por dentro.
 */
export function GeneralFundCard() {
  const { fund, fundFailed, donate, donateBusy } = useSite();

  return (
    <InView amount={0.2}>
      <article className="rise-block grid gap-8 rounded-3xl border-2 border-ink bg-palette-2 p-6 shadow-hard-lg sm:p-9 lg:grid-cols-[3fr_2fr] lg:items-end lg:gap-12">
        <div className="flex flex-col gap-3">
          <h3 className="font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl">
            Donde más se necesite
          </h3>
          <p className="max-w-[46ch] text-lg">
            Tu donación llega directo a la cuenta de la fundación y ella la usa en lo más urgente
            de cada mes. Después puedes comprobar que llegó.
          </p>
        </div>

        <div className="flex flex-col items-start gap-4">
          {fund ? (
            <FundAmount fund={fund} />
          ) : fundFailed ? (
            <p role="alert" className="font-semibold">
              No pudimos leer cuánto se ha recibido este mes. Igual puedes donar.
            </p>
          ) : (
            <p role="status" className="h-16 w-44 animate-pulse rounded-2xl bg-ink/10">
              <span className="sr-only">Leyendo lo recibido este mes…</span>
            </p>
          )}
          <button
            type="button"
            onClick={() => donate()}
            disabled={donateBusy}
            className={`${BUTTON_INK} [--pop-color:var(--color-card)]`}
          >
            Donar
          </button>
        </div>
      </article>
    </InView>
  );
}
