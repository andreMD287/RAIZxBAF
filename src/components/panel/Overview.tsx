"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/campaign/format";
import { GENERAL_ID } from "@/lib/needs/types";
import { monthStart } from "@/lib/needs/rules";
import { dailyTotals, panelTodos, receivedSince } from "@/lib/panel/overview";
import { approxCop, formatCop } from "@/lib/rates/cop";
import { Figure } from "../income/Figure";
import { IncomeList } from "../income/IncomeList";
import { ExternalIcon } from "../icons";
import { BUTTON_INK, LINK } from "../ui";
import { campaignStatusTag } from "./campaignStatus";
import { DailyChart } from "./DailyChart";
import { usePanelView } from "./PanelContext";
import { useCopRate } from "../useCopRate";

const CARD = "flex flex-col gap-4 rounded-3xl border-2 border-ink bg-card p-5 shadow-hard sm:p-6";
const CARD_TITLE = "font-display text-2xl leading-none font-extrabold tracking-[-0.02em]";

/** Barra fina de avance: cuánto de un total. */
function Share({ value, of }: { value: number; of: number }) {
  const percent = of > 0 ? Math.min(100, (value / of) * 100) : 0;
  return (
    <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
    </span>
  );
}

/** Lo primero que ve la fundación: cuánto tiene, qué le llegó y qué le toca hacer. */
export function Overview() {
  const { view } = usePanelView();
  const { income, needs, campaigns } = view;
  const { summary, asset } = income;
  // La fecha se fija al abrir el resumen; los datos se refrescan solos.
  const [now] = useState(() => new Date());
  /** La fundación paga sus gastos en pesos: el saldo se muestra también así. */
  const copRate = useCopRate();

  const todos = panelTodos(view);
  const thisMonth = receivedSince(income.items, monthStart(now));
  const daily = dailyTotals(income.items, now, 14);
  const monthName = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", month: "long" }).format(now);

  const destinations = [
    { label: "Para necesidades", value: summary.fromNeeds },
    { label: "Donde más se necesite", value: summary.fromGeneral },
    { label: "A campañas", value: summary.fromCampaigns },
    { label: "Aportes de contrapartida", value: summary.fromMatch },
    { label: "Otros ingresos", value: summary.fromOther },
  ].filter((row) => row.value > 0);

  const activeNeeds = needs.filter((need) => need.active && need.id !== GENERAL_ID);
  const running = campaigns.filter(
    ({ campaign }) => campaign.status === "open" || campaign.status === "goal_met",
  );

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.035em] text-balance sm:text-5xl">
          Hola, {income.foundationName}
        </h1>
        <p className="text-muted-foreground">
          Así va la cuenta de la fundación hoy. Los montos se actualizan solos cada pocos segundos.
          {copRate !== null && income.balance > 0 && (
            <>
              {" "}
              El saldo disponible equivale a cerca de{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {formatCop(approxCop(income.balance, copRate))}
              </span>{" "}
              pesos, con la TRM de hoy.
            </>
          )}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <dl className="contents">
          <Figure
            label="Disponible en la cuenta"
            value={income.balance}
            unit={asset}
            color="bg-palette-2"
            strong
            className="lg:col-span-2"
          />
        </dl>
        <section aria-labelledby="pendientes-titulo" className={`${CARD} ${todos.length > 0 ? "bg-palette-1/40" : ""}`}>
          <h2 id="pendientes-titulo" className={CARD_TITLE}>
            {todos.length === 0 ? "Todo al día" : todos.length === 1 ? "1 pendiente" : `${todos.length} pendientes`}
          </h2>
          {todos.length === 0 ? (
            <p className="text-muted-foreground">
              No hay nada que te toque hacer ahora. Aquí te avisamos cuando una campaña cumpla su
              meta o venza.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {todos.map((todo) => (
                <li key={todo.key} className="flex flex-col items-start gap-1.5">
                  <p className="font-semibold">{todo.title}</p>
                  <p className="text-sm">{todo.detail}</p>
                  <Link href={todo.href} className={`${LINK} min-h-11`}>
                    {todo.cta}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Figure label={`Recibido en ${monthName}`} value={thisMonth} unit={asset} color="bg-palette-5" />
        <Figure label="Recibido desde el inicio" value={summary.total} unit={asset} color="bg-palette-4" />
        <Figure
          label={summary.donors === 1 ? "Persona que ha donado" : "Personas que han donado"}
          value={summary.donors}
          color="bg-palette-3"
        />
      </dl>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <DailyChart totals={daily} asset={asset} />
        </div>
        <section aria-labelledby="destinos-titulo" className={`${CARD} lg:col-span-2`}>
          <h2 id="destinos-titulo" className={CARD_TITLE}>
            Para qué donaron
          </h2>
          {destinations.length === 0 ? (
            <p className="text-muted-foreground">Cuando llegue la primera donación verás aquí su destino.</p>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {destinations.map((row) => (
                <li key={row.label} className="flex flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span>{row.label}</span>
                    <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">
                      {money(row.value)} {asset}
                    </span>
                  </span>
                  <Share value={row.value} of={summary.total} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="necesidades-resumen-titulo" className={CARD}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="necesidades-resumen-titulo" className={CARD_TITLE}>
              Necesidades en {monthName}
            </h2>
            <Link href="/fundacion/necesidades" className={LINK}>
              Administrar
            </Link>
          </div>
          {activeNeeds.length === 0 ? (
            <p className="text-muted-foreground">No tienes necesidades publicadas en el sitio.</p>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {activeNeeds.map((need) => (
                <li key={need.id} className="flex flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span>{need.title}</span>
                    <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">
                      {money(need.raisedThisMonth)}
                      {need.monthlyGoal !== null && ` de ${money(need.monthlyGoal)}`} {asset}
                    </span>
                  </span>
                  {need.monthlyGoal !== null && <Share value={need.raisedThisMonth} of={need.monthlyGoal} />}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="campanas-resumen-titulo" className={CARD}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="campanas-resumen-titulo" className={CARD_TITLE}>
              Campañas en curso
            </h2>
            <Link href="/fundacion/campanas" className={LINK}>
              Administrar
            </Link>
          </div>
          {running.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-muted-foreground">No hay ninguna campaña con contrapartida en curso.</p>
              <Link href="/fundacion/campanas" className={BUTTON_INK}>
                Crear una campaña
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {running.map(({ campaign }) => (
                <li key={campaign.id} className="flex flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {campaign.title}
                      <span
                        className={`rounded-full border-2 border-ink px-2 py-0.5 text-xs font-bold ${campaignStatusTag(campaign).color}`}
                      >
                        {campaignStatusTag(campaign).text}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">
                      {money(campaign.raisedAmount)} de {money(campaign.goalAmount)} {campaign.asset}
                    </span>
                  </span>
                  <Share value={campaign.raisedAmount} of={campaign.goalAmount} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="ultimos-titulo" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="ultimos-titulo" className={CARD_TITLE}>
            Últimos ingresos
          </h2>
          <Link href="/fundacion/ingresos" className={LINK}>
            Ver todos ({summary.count})
          </Link>
        </div>
        <IncomeList
          items={income.items.slice(0, 5)}
          asset={asset}
          empty="Todavía no ha llegado ninguna donación. Comparte el enlace del sitio para recibir la primera."
        />
        <p className="text-muted-foreground">
          El dinero está en la billetera de la fundación: solo la fundación lo puede mover.{" "}
          <a className={LINK} href={income.foundationUrl} target="_blank" rel="noreferrer">
            Ver la cuenta en el explorador público
            <ExternalIcon />
          </a>
        </p>
      </section>
    </>
  );
}
