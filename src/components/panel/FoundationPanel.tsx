"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { IncomeKind } from "@/lib/stellar/income";
import { Figure } from "../income/Figure";
import { IncomeList } from "../income/IncomeList";
import { ExternalIcon } from "../icons";
import { BUTTON_INK, BUTTON_OUTLINE, FOCUS, LINK, PAGE } from "../ui";
import { CampaignsManager } from "./CampaignsManager";
import { NeedsManager } from "./NeedsManager";
import { usePanel } from "./usePanel";

type Filter = "all" | IncomeKind;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "need", label: "Necesidades" },
  { value: "general", label: "Sin destino" },
  { value: "campaign", label: "Campañas" },
  { value: "match", label: "Contrapartida" },
  { value: "other", label: "Otros" },
];

const H2 = "font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-4xl";

/** Lo que la fundación ve al entrar: cuánto tiene, cómo va la campaña y qué le ha llegado. */
export function FoundationPanel() {
  const router = useRouter();
  const { state, refresh } = usePanel();
  const [filter, setFilter] = useState<Filter>("all");

  // Si la sesión vence con el panel abierto, se vuelve a la entrada.
  useEffect(() => {
    if (state.kind === "signed_out") router.refresh();
  }, [state.kind, router]);

  async function signOut() {
    await fetch("/api/fundacion/sesion", { method: "DELETE" });
    router.refresh();
  }

  if (state.kind === "loading" || state.kind === "signed_out") {
    return (
      <main className={`${PAGE} flex flex-col gap-8 py-10 sm:py-14`}>
        <p role="status" className="font-display text-xl font-bold">
          Leyendo la cuenta de la fundación en la red…
        </p>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[2.5rem] border-2 border-ink/20 bg-muted" />
      </main>
    );
  }
  if (state.kind === "error") {
    return (
      <main className={`${PAGE} flex flex-col items-start gap-4 py-10 sm:py-14`}>
        <p role="alert" className="font-display text-xl font-semibold text-destructive">
          {state.message}
        </p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </main>
    );
  }

  const { view } = state;
  const { income } = view;
  const { summary, asset } = income;
  const items = filter === "all" ? income.items : income.items.filter((item) => item.kind === filter);

  return (
    <main className={`${PAGE} flex flex-col gap-10 py-10 sm:gap-14 sm:py-14`}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-5xl leading-[0.92] font-extrabold tracking-[-0.035em] sm:text-7xl">
            Donaciones recibidas
          </h1>
          <p className="text-lg font-semibold">{income.foundationName}</p>
        </div>
        <button type="button" onClick={signOut} className={BUTTON_OUTLINE}>
          Cerrar sesión
        </button>
      </header>

      <section aria-label="Resumen" className="flex flex-col gap-4">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Figure
            label="Disponible en la cuenta"
            value={income.balance}
            unit={asset}
            color="bg-palette-2"
            strong
            className="sm:col-span-2 lg:col-span-4"
          />
          <Figure label="Total recibido" value={summary.total} unit={asset} color="bg-palette-5" className="sm:col-span-2" />
          <Figure
            label={summary.donors === 1 ? "Persona que ha donado" : "Personas que han donado"}
            value={summary.donors}
            color="bg-palette-1"
          />
          <Figure label={summary.count === 1 ? "Ingreso" : "Ingresos"} value={summary.count} color="bg-palette-3" />
        </dl>
        <p className="max-w-[70ch] text-muted-foreground">
          El dinero está en la billetera de la fundación y solo ella lo puede mover.{" "}
          <a className={LINK} href={income.foundationUrl} target="_blank" rel="noreferrer">
            Ver la cuenta en la red
            <ExternalIcon />
          </a>
        </p>
      </section>

      <section className="flex flex-col gap-5" aria-labelledby="necesidades-panel-titulo">
        <div className="flex flex-col gap-2">
          <h2 id="necesidades-panel-titulo" className={H2}>
            Para qué pides donaciones
          </h2>
          <p className="max-w-[64ch] text-muted-foreground">
            Cada necesidad aparece en el inicio del sitio con su botón para donar. El dinero llega
            igual a la cuenta de la fundación; la necesidad dice para qué lo dio la persona.
          </p>
        </div>
        <NeedsManager needs={view.needs} onChanged={refresh} />
      </section>

      <section className="flex flex-col gap-5" aria-labelledby="campana-panel-titulo">
        <div className="flex flex-col gap-2">
          <h2 id="campana-panel-titulo" className={H2}>
            Campañas con contrapartida
          </h2>
          <p className="max-w-[64ch] text-muted-foreground">
            Sirven para un momento especial: alguien promete un aporte y solo se entrega si la
            comunidad cumple una meta antes de una fecha.
          </p>
        </div>
        <CampaignsManager campaigns={view.campaigns} canExecute={view.canExecute} onChanged={refresh} />
      </section>

      <section className="flex flex-col gap-5" aria-labelledby="ingresos-panel-titulo">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="ingresos-panel-titulo" className={H2}>
            Ingresos
          </h2>
          <a href="/api/fundacion/ingresos" download className={BUTTON_INK}>
            Descargar para Excel
          </a>
        </div>
        <div role="group" aria-label="Filtrar ingresos" className="flex flex-wrap gap-2">
          {FILTERS.map((option) => {
            const active = filter === option.value;
            const count =
              option.value === "all"
                ? income.items.length
                : income.items.filter((item) => item.kind === option.value).length;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink px-4 font-semibold transition-colors duration-150 ${FOCUS} ${
                  active ? "bg-ink text-on-ink" : "bg-card hover:bg-palette-2"
                }`}
              >
                {option.label}
                <span className={`tabular-nums ${active ? "text-on-ink-muted" : "text-muted-foreground"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <IncomeList
          items={items}
          asset={asset}
          empty={
            filter === "all"
              ? "Todavía no ha llegado ninguna donación. Comparte el enlace del sitio para recibir la primera."
              : "No hay ingresos de este tipo."
          }
        />
      </section>
    </main>
  );
}
