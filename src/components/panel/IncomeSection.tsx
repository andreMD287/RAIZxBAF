"use client";

import { useState } from "react";
import type { IncomeKind } from "@/lib/stellar/income";
import { IncomeList } from "../income/IncomeList";
import { BUTTON_INK, FOCUS } from "../ui";
import { usePanelView } from "./PanelContext";
import { SectionTitle } from "./SectionTitle";

type Filter = "all" | IncomeKind;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "need", label: "Necesidades" },
  { value: "general", label: "Sin destino" },
  { value: "campaign", label: "Campañas" },
  { value: "match", label: "Contrapartida" },
  { value: "other", label: "Otros" },
];

/** Todo lo que ha entrado a la cuenta, con filtro por destino y descarga para la contabilidad. */
export function IncomeSection() {
  const { view } = usePanelView();
  const { income } = view;
  const [filter, setFilter] = useState<Filter>("all");
  const items = filter === "all" ? income.items : income.items.filter((item) => item.kind === filter);

  return (
    <>
      <SectionTitle
        title="Ingresos"
        action={
          <a href="/api/fundacion/ingresos" download className={BUTTON_INK}>
            Descargar para Excel
          </a>
        }
      >
        Cada ingreso se lee de la red de Stellar y trae su comprobante.
      </SectionTitle>

      <div className="flex flex-col gap-5">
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
          asset={income.asset}
          empty={
            filter === "all"
              ? "Todavía no ha llegado ninguna donación. Comparte el enlace del sitio para recibir la primera."
              : "No hay ingresos de este tipo."
          }
        />
      </div>
    </>
  );
}
