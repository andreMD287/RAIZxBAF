"use client";

import { useState } from "react";
import { money } from "@/lib/campaign/format";
import type { DayTotal } from "@/lib/panel/overview";

const dayLabel = (day: string, long = false) =>
  new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    day: "numeric",
    month: long ? "long" : "short",
  }).format(new Date(`${day}T12:00:00Z`));

/**
 * Lo recibido cada día. Una sola serie, así que un solo color y sin leyenda;
 * al pasar por una barra (o llegar a ella con el teclado) se lee su día arriba.
 */
export function DailyChart({ totals, asset }: { totals: DayTotal[]; asset: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...totals.map((total) => total.amount), 0);
  const periodAmount = totals.reduce((sum, total) => sum + total.amount, 0);
  const periodCount = totals.reduce((sum, total) => sum + total.count, 0);
  const shown = active === null ? null : totals[active];
  // Solo se rotulan el primer día, el del medio y hoy: el resto se lee al pasar.
  const labelled = new Set([0, Math.floor((totals.length - 1) / 2), totals.length - 1]);

  return (
    <figure className="flex h-full flex-col gap-4 rounded-3xl border-2 border-ink bg-card p-5 shadow-hard sm:p-6">
      <figcaption className="flex flex-col gap-1">
        <span className="font-semibold">Recibido por día, últimos {totals.length} días</span>
        <span aria-live="polite" className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] tabular-nums">
          {money(shown ? shown.amount : Math.round(periodAmount * 1e7) / 1e7)}{" "}
          <span className="text-base font-bold tracking-normal">{asset}</span>
        </span>
        <span className="text-sm text-muted-foreground">
          {shown
            ? `${dayLabel(shown.day, true)}: ${shown.count === 1 ? "1 ingreso" : `${shown.count} ingresos`}`
            : `${periodCount === 1 ? "1 ingreso" : `${periodCount} ingresos`} en el periodo`}
        </span>
      </figcaption>

      <ol
        className="flex h-36 items-stretch gap-0.5 border-b-2 border-ink/25"
        onMouseLeave={() => setActive(null)}
      >
        {totals.map((total, index) => {
          const height = max > 0 ? (total.amount / max) * 100 : 0;
          return (
            <li
              key={total.day}
              tabIndex={0}
              aria-label={`${dayLabel(total.day, true)}: ${money(total.amount)} ${asset}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              className="group flex flex-1 cursor-default items-end rounded-t-md outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span
                aria-hidden="true"
                style={{ height: `${height}%` }}
                className={`w-full rounded-t-[4px] bg-primary transition-colors duration-150 group-hover:bg-ink group-focus-visible:bg-ink ${total.amount > 0 ? "min-h-1" : ""}`}
              />
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="flex gap-0.5 text-sm text-muted-foreground">
        {totals.map((total, index) => (
          <span key={total.day} className="flex-1 overflow-visible text-center whitespace-nowrap">
            {labelled.has(index) ? (index === totals.length - 1 ? "hoy" : dayLabel(total.day)) : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}
