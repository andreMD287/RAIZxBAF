"use client";

import { ExternalIcon } from "../icons";
import { useSite } from "../site/SiteProvider";
import { BUTTON_INK, LINK } from "../ui";
import { Figure } from "./Figure";
import { IncomeList } from "./IncomeList";
import { useIncome } from "./useIncome";

/** Todo lo que ha recibido la fundación, para cualquiera que quiera revisarlo. */
export function Transparency() {
  const { donationsMade } = useSite();
  const { state, refresh } = useIncome(donationsMade);

  if (state.kind === "loading") {
    return (
      <div role="status" className="h-80 animate-pulse rounded-[2.5rem] border-2 border-ink/20 bg-muted">
        <span className="sr-only">Leyendo los ingresos en la red…</span>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="font-display text-xl font-bold text-destructive">
          {state.message}
        </p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </div>
    );
  }

  const { income } = state;
  const { summary, asset } = income;
  return (
    <div className="flex flex-col gap-10 sm:gap-14">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Figure
          label="Total recibido"
          value={summary.total}
          unit={asset}
          color="bg-palette-2"
          strong
          className="sm:col-span-2 lg:col-span-3"
        />
        <Figure
          label={summary.donors === 1 ? "Persona que ha donado" : "Personas que han donado"}
          value={summary.donors}
          color="bg-palette-1"
          strong
          className="sm:col-span-2 lg:col-span-1"
        />
        <Figure label="Para necesidades" value={summary.fromNeeds} unit={asset} color="bg-palette-3" />
        <Figure label="Donde más se necesite" value={summary.fromGeneral} unit={asset} color="bg-palette-4" />
        <Figure label="A campañas" value={summary.fromCampaigns} unit={asset} color="bg-palette-5" />
        <Figure label="Aportes de contrapartida" value={summary.fromMatch} unit={asset} />
        {summary.fromOther > 0 && (
          <Figure label="Otros ingresos" value={summary.fromOther} unit={asset} />
        )}
      </dl>
      {summary.fromOther > 0 && (
        <p className="-mt-4 max-w-[70ch] text-muted-foreground sm:-mt-8">
          «Otros ingresos» es lo que llegó a la cuenta sin venir de una donación hecha desde este
          sitio.
        </p>
      )}

      <section className="flex flex-col gap-5" aria-labelledby="ingresos-titulo">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="ingresos-titulo" className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-4xl">
            Ingresos, uno por uno
          </h2>
          <a className={LINK} href={income.foundationUrl} target="_blank" rel="noreferrer">
            Ver la cuenta de la fundación en el explorador público
            <ExternalIcon />
          </a>
        </div>
        <IncomeList
          items={income.items}
          asset={asset}
          empty="La fundación todavía no ha recibido donaciones."
        />
      </section>
    </div>
  );
}
