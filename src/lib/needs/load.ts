import { loadLedger } from "../income/load";
import { buildGeneralFund } from "./build";
import type { GeneralFund } from "./types";

/** Lo recibido para usar donde más se necesite, leído de la red. */
export async function loadGeneralFund(now: Date = new Date()): Promise<GeneralFund> {
  const ledger = await loadLedger();
  return buildGeneralFund(ledger.income, now);
}
