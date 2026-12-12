"use client";

import { money } from "@/lib/campaign/format";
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
      <div role="status" className="h-80 animate-pulse rounded-3xl bg-muted">
        <span className="sr-only">Leyendo los ingresos en la red…</span>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="font-display text-xl font-semibold text-destructive">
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
      <dl className="flex flex-wrap items-end gap-x-12 gap-y-7 rounded-3xl bg-muted p-6 sm:p-10">
        <Figure label="Total recibido" value={money(summary.total)} unit={asset} strong />
        <Figure label="Donaciones a campañas" value={money(summary.fromCampaigns)} unit={asset} />
        <Figure label="Aportes de contrapartida" value={money(summary.fromMatch)} unit={asset} />
        {summary.fromOther > 0 && (
          <Figure label="Otros ingresos" value={money(summary.fromOther)} unit={asset} />
        )}
        <Figure
          label={summary.donors === 1 ? "Persona que ha donado" : "Personas que han donado"}
          value={String(summary.donors)}
        />
      </dl>

      <section className="flex flex-col gap-5" aria-labelledby="ingresos-titulo">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="ingresos-titulo" className="font-display text-2xl font-semibold sm:text-3xl">
            Ingresos, uno por uno
          </h2>
          <a className={LINK} href={income.foundationUrl} target="_blank" rel="noreferrer">
            Ver la cuenta de la fundación en la red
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
