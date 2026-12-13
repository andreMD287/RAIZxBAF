"use client";

import type { CSSProperties } from "react";
import { money } from "@/lib/campaign/format";
import { GENERAL_ID, type NeedView } from "@/lib/needs/types";
import { CountUp } from "../motion/CountUp";
import { InView } from "../motion/InView";
import { BUTTON_INK } from "../ui";
import { useSite } from "./SiteProvider";

/** Cada necesidad toma un color de la paleta, en orden. */
const COLORS = ["bg-palette-5", "bg-palette-1", "bg-palette-3", "bg-palette-4"];

function monthName(): string {
  return new Date().toLocaleString("es-CO", { month: "long", timeZone: "America/Bogota" });
}

function NeedCard({ need, color, order }: { need: NeedView; color: string; order: number }) {
  const { donate, donateBusy } = useSite();
  const general = need.id === GENERAL_ID;
  const goal = need.monthlyGoal;
  const progress = goal ? Math.min(100, (need.raisedThisMonth / goal) * 100) : 0;

  return (
    <li
      className={`rise-block flex ${general ? "sm:col-span-2 lg:col-span-1 lg:row-span-2" : ""}`}
      style={{ "--i": order } as CSSProperties}
    >
      <article
        className={`flex w-full flex-col gap-5 rounded-3xl border-2 border-ink p-6 shadow-hard transition-[transform,box-shadow] duration-200 ease-out hover:-translate-x-1 hover:-translate-y-1 hover:-rotate-1 hover:shadow-hard-lg ${general ? "bg-palette-2" : color}`}
      >
        <div className="flex flex-col gap-2">
          <h3
            className={`font-display leading-[0.95] font-extrabold tracking-[-0.03em] text-balance ${general ? "text-4xl sm:text-5xl" : "text-3xl"}`}
          >
            {need.title}
          </h3>
          <p className={general ? "text-lg" : ""}>{need.description}</p>
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <p className="flex flex-col">
            <span className="font-display text-5xl leading-[0.9] font-extrabold tracking-[-0.04em]">
              <CountUp value={need.raisedThisMonth} />
              <span className="ml-1.5 text-xl font-bold tracking-normal">USDC</span>
            </span>
            <span className="mt-1.5 font-semibold">
              {goal
                ? `de ${money(goal)} USDC que hacen falta en ${monthName()}`
                : need.raisedThisMonth > 0
                  ? `recibidos en ${monthName()}`
                  : `en ${monthName()}: sé la primera persona en ayudar`}
            </span>
          </p>

          {goal && (
            <div
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Avance de ${need.title} este mes`}
              className="h-5 overflow-hidden rounded-full border-2 border-ink bg-card"
            >
              <span
                className="meter-segment block h-full bg-ink"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => donate(need.id)}
            disabled={donateBusy}
            className={`${BUTTON_INK} self-start [--pop-color:var(--color-card)]`}
          >
            {general ? "Donar" : "Donar para esto"}
          </button>
        </div>
      </article>
    </li>
  );
}

/** Las necesidades de la fundación, cada una con lo que ha recibido este mes y su botón para donar. */
export function NeedsBoard() {
  const { needs, needsFailed, refresh } = useSite();

  if (needs === null && needsFailed) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl border-2 border-ink bg-card p-6 shadow-hard">
        <p role="alert" className="font-display text-xl font-bold">
          No pudimos cargar en qué puedes ayudar.
        </p>
        <p>Puede ser un problema momentáneo de conexión. Igual puedes donar para donde más se necesite.</p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </div>
    );
  }
  if (needs === null) {
    return (
      <div role="status" className="h-72 animate-pulse rounded-3xl border-2 border-ink/20 bg-muted">
        <span className="sr-only">Leyendo las necesidades de la fundación…</span>
      </div>
    );
  }

  const active = needs.filter((need) => need.active);
  return (
    <InView as="ul" amount={0.15} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {active.map((need, index) => (
        <NeedCard key={need.id} need={need} color={COLORS[index % COLORS.length]} order={index} />
      ))}
    </InView>
  );
}
