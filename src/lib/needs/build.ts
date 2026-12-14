import { stroopsToNumber } from "../campaign/money";
import type { Income } from "../stellar/income";
import { monthStart } from "./rules";
import { GENERAL_ID, type GeneralFund, type Need, type NeedView } from "./types";

/** Las donaciones sin destino se muestran como una necesidad más, siempre la primera. */
export const GENERAL_NEED = {
  id: GENERAL_ID,
  title: "Donde más se necesite",
  description: "La fundación lo usa en lo más urgente de cada mes.",
} as const;

function totals(income: Income[], since: Date) {
  let total = BigInt(0);
  let thisMonth = BigInt(0);
  for (const entry of income) {
    total += entry.amount;
    if (Date.parse(entry.at) >= since.getTime()) thisMonth += entry.amount;
  }
  return {
    raisedTotal: stroopsToNumber(total),
    raisedThisMonth: stroopsToNumber(thisMonth),
    donations: income.length,
  };
}

/**
 * Lo que el sitio muestra de cada necesidad: primero las donaciones generales
 * y luego las necesidades en el orden en que la fundación las creó, cada una
 * con lo recibido en total y en el mes en curso.
 */
export function buildNeedViews(needs: Need[], income: Income[], now: Date = new Date()): NeedView[] {
  const since = monthStart(now);
  const general: NeedView = {
    ...GENERAL_NEED,
    monthlyGoal: null,
    active: true,
    ...totals(income.filter((entry) => entry.kind === "general"), since),
  };
  const views = needs.map((need): NeedView => ({
    id: need.id,
    title: need.title,
    description: need.description,
    monthlyGoal: need.monthlyGoal === null ? null : Number(need.monthlyGoal),
    active: need.active,
    ...totals(income.filter((entry) => entry.kind === "need" && entry.needId === need.id), since),
  }));
  return [general, ...views];
}

/**
 * Lo único que ve quien dona fuera de las campañas: cuánto ha recibido la
 * fundación para usar donde más se necesite. Suma las donaciones sin destino
 * y las que en su momento llegaron marcadas para una necesidad, porque esa
 * lista es interna de la fundación y no se publica.
 */
export function buildGeneralFund(income: Income[], now: Date = new Date()): GeneralFund {
  const open = income.filter((entry) => entry.kind === "general" || entry.kind === "need");
  return totals(open, monthStart(now));
}
