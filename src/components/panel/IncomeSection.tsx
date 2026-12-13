"use client";

import { useState } from "react";
import { money } from "@/lib/campaign/format";
import { incomeCsv } from "@/lib/income/csv";
import { bogotaDay, incomeMonths, monthOf } from "@/lib/panel/overview";
import type { IncomeKind } from "@/lib/stellar/income";
import { IncomeList } from "../income/IncomeList";
import { BUTTON_INK, FOCUS } from "../ui";
import { usePanelView } from "./PanelContext";
import { SectionTitle } from "./SectionTitle";

type Filter = "all" | IncomeKind;

/** Los destinos se llaman igual que en la página de transparencia del sitio. */
const FILTERS: { value: Filter; label: string; file: string }[] = [
  { value: "all", label: "Todos", file: "" },
  { value: "need", label: "Para necesidades", file: "-necesidades" },
  { value: "general", label: "Donde más se necesite", file: "-donde-mas-se-necesite" },
  { value: "campaign", label: "A campañas", file: "-campanas" },
  { value: "match", label: "Aportes de contrapartida", file: "-contrapartida" },
  { value: "other", label: "Otros ingresos", file: "-otros" },
];

/** "2026-12" como "diciembre de 2026". */
const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(`${month}-15T12:00:00Z`),
  );

/**
 * Todo lo que ha entrado a la cuenta, con filtro por mes y por destino. La
 * descarga para la contabilidad trae lo mismo que se está viendo en la lista.
 */
export function IncomeSection() {
  const { view } = usePanelView();
  const { income } = view;
  const [filter, setFilter] = useState<Filter>("all");
  const [month, setMonth] = useState("all");

  const months = incomeMonths(income.items);
  const inMonth = month === "all" ? income.items : income.items.filter((item) => monthOf(item.at) === month);
  const items = filter === "all" ? inMonth : inMonth.filter((item) => item.kind === filter);
  const total = Math.round(items.reduce((sum, item) => sum + item.amount, 0) * 1e7) / 1e7;
  const filtered = filter !== "all" || month !== "all";

  /** Arma el archivo con los ingresos que se ven y lo entrega al navegador. */
  function download() {
    const file = new Blob([incomeCsv({ items, asset: income.asset })], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    const period = month === "all" ? bogotaDay(new Date()) : month;
    link.href = url;
    link.download = `ingresos-${period}${FILTERS.find((option) => option.value === filter)?.file ?? ""}.csv`;
    link.click();
    // El navegador ya tomó el archivo: se suelta la memoria un momento después.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <SectionTitle
        title="Ingresos"
        action={
          <button type="button" onClick={download} disabled={items.length === 0} className={BUTTON_INK}>
            Descargar para Excel
          </button>
        }
      >
        Todo lo que ha entrado a la cuenta de la fundación. Cada ingreso trae su comprobante.
      </SectionTitle>

      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <label htmlFor="ingresos-mes" className="font-semibold">
            Mes
          </label>
          <select
            id="ingresos-mes"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className={`min-h-11 max-w-full cursor-pointer rounded-full border-2 border-ink bg-card px-4 font-semibold ${FOCUS}`}
          >
            <option value="all">Todos los meses</option>
            {months.map((option) => (
              <option key={option} value={option}>
                {monthLabel(option)}
              </option>
            ))}
          </select>
        </div>

        <div role="group" aria-label="Filtrar ingresos por destino" className="flex flex-wrap gap-2">
          {FILTERS.map((option) => {
            const active = filter === option.value;
            const count =
              option.value === "all"
                ? inMonth.length
                : inMonth.filter((item) => item.kind === option.value).length;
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

        <div className="flex flex-col gap-1 text-muted-foreground">
          <p aria-live="polite">
            <span className="font-semibold text-foreground">
              {items.length === 1 ? "1 ingreso" : `${items.length} ingresos`}, {money(total)} {income.asset}
            </span>
            {month !== "all" && ` en ${monthLabel(month)}`}. La descarga para Excel trae estos mismos
            ingresos.
          </p>
          <p>
            «Otros ingresos» es lo que llegó a la cuenta sin venir de una donación hecha desde el
            sitio.
          </p>
        </div>

        <IncomeList
          items={items}
          asset={income.asset}
          empty={
            filtered
              ? "No hay ingresos con ese filtro. Prueba con otro mes o con otro destino."
              : "Todavía no ha llegado ninguna donación. Comparte el enlace del sitio para recibir la primera."
          }
        />
      </div>
    </>
  );
}
