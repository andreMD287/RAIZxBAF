import { loadLedger } from "../income/load";
import { buildNeedViews } from "./build";
import type { NeedView } from "./types";

/** Las necesidades de la fundación con lo recibido para cada una, leído de la red. */
export async function loadNeeds(now: Date = new Date()): Promise<NeedView[]> {
  const ledger = await loadLedger();
  return buildNeedViews(ledger.needs, ledger.income, now);
}
