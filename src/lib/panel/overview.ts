import type { IncomeItem } from "../income/types";
import { GENERAL_ID } from "../needs/types";
import type { PanelView } from "./types";

/**
 * Lo que el resumen del panel calcula a partir de lo que ya llegó de la red:
 * qué tiene pendiente la fundación, cuánto entró cada día y cuánto en un periodo.
 */

/** Algo que la fundación debería hacer ahora, con el lugar del panel donde se hace. */
export interface PanelTodo {
  key: string;
  title: string;
  detail: string;
  href: string;
  cta: string;
}

const CAMPAIGNS = "/fundacion/campanas";
const NEEDS = "/fundacion/necesidades";

export function panelTodos(view: Pick<PanelView, "campaigns" | "needs" | "canExecute">): PanelTodo[] {
  const todos: PanelTodo[] = [];

  for (const { campaign, nextAction } of view.campaigns) {
    if (nextAction === "release") {
      todos.push({
        key: `entregar-${campaign.id}`,
        title: `${campaign.title} cumplió su meta`,
        detail: "Pide la entrega del aporte de contrapartida a la cuenta de la fundación.",
        href: CAMPAIGNS,
        cta: "Pedir la entrega",
      });
    } else if (nextAction === "refund") {
      todos.push({
        key: `devolver-${campaign.id}`,
        title: `${campaign.title} venció sin cumplir la meta`,
        detail: "Devuelve el aporte a quien lo comprometió para cerrar la campaña.",
        href: CAMPAIGNS,
        cta: "Devolver el aporte",
      });
    } else if (campaign.status === "open" && !campaign.matchLocked) {
      todos.push({
        key: `bloquear-${campaign.id}`,
        title: `${campaign.title} espera su aporte`,
        detail: `Envíale a ${campaign.matchDonorName} el enlace para que lo bloquee. Hasta entonces no recibe donaciones.`,
        href: CAMPAIGNS,
        cta: "Copiar el enlace",
      });
    }
  }

  if (!view.needs.some((need) => need.active && need.id !== GENERAL_ID)) {
    todos.push({
      key: "sin-necesidades",
      title: "No tienes necesidades publicadas",
      detail: "Cuéntale a la gente para qué pides donaciones: el arriendo, la comida, los materiales.",
      href: NEEDS,
      cta: "Publicar una necesidad",
    });
  }

  const moves = todos.some((todo) => todo.key.startsWith("entregar-") || todo.key.startsWith("devolver-"));
  if (moves && !view.canExecute) {
    todos.push({
      key: "sin-llaves",
      title: "El sitio no puede mover aportes todavía",
      detail: "Faltan las llaves del servidor que piden la entrega o la devolución al contrato.",
      href: CAMPAIGNS,
      cta: "Ver las campañas",
    });
  }

  return todos;
}

const BOGOTA_OFFSET_MS = 5 * 3600_000;
const DAY_MS = 24 * 3600_000;

/** El día de un instante en hora de Colombia, como "2026-12-13". */
export function bogotaDay(at: Date): string {
  return new Date(at.getTime() - BOGOTA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Suma montos en USDC sin arrastrar los decimales sobrantes de la coma flotante. */
const sum = (a: number, b: number) => Math.round((a + b) * 1e7) / 1e7;

export interface DayTotal {
  /** Día en hora de Colombia, "AAAA-MM-DD". */
  day: string;
  amount: number;
  count: number;
}

/** Lo recibido en cada uno de los últimos `days` días, del más antiguo a hoy, sin saltarse días vacíos. */
export function dailyTotals(
  items: Pick<IncomeItem, "at" | "amount">[],
  now: Date,
  days: number,
): DayTotal[] {
  const totals: DayTotal[] = [];
  for (let back = days - 1; back >= 0; back--) {
    totals.push({ day: bogotaDay(new Date(now.getTime() - back * DAY_MS)), amount: 0, count: 0 });
  }
  const byDay = new Map(totals.map((total) => [total.day, total]));
  for (const item of items) {
    const total = byDay.get(bogotaDay(new Date(item.at)));
    if (!total) continue;
    total.amount = sum(total.amount, item.amount);
    total.count += 1;
  }
  return totals;
}

/** Lo recibido desde un instante, inclusive. */
export function receivedSince(items: Pick<IncomeItem, "at" | "amount">[], since: Date): number {
  return items
    .filter((item) => new Date(item.at).getTime() >= since.getTime())
    .reduce((total, item) => sum(total, item.amount), 0);
}
