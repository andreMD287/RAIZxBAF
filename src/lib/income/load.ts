import { readCampaignConfig, readCampaigns, readNeeds } from "../campaign/config";
import type { CampaignConfig } from "../campaign/types";
import type { Need } from "../needs/types";
import { fetchUsdcBalance } from "../stellar/balance";
import { fetchPayments, type HorizonPayment } from "../stellar/donations";
import { selectIncome, type Income } from "../stellar/income";
import { buildIncomeView } from "./build";
import type { IncomeView } from "./types";

/** Lo guardado por la fundación más sus ingresos clasificados, leídos de la red. */
export interface Ledger {
  foundation: { name: string; address: string };
  campaigns: CampaignConfig[];
  needs: Need[];
  /** Los movimientos de la cuenta tal como los entrega la red, para no leerlos dos veces. */
  payments: HorizonPayment[];
  income: Income[];
}

/** Lee una sola vez los pagos de la fundación y los clasifica por destino. */
export async function loadLedger(): Promise<Ledger> {
  const [campaigns, needs, featured] = await Promise.all([
    readCampaigns(),
    readNeeds(),
    readCampaignConfig(),
  ]);
  const foundation = { name: featured.foundationName, address: featured.foundationAddress };
  const payments = await fetchPayments(foundation.address);
  const income = selectIncome(payments, {
    foundationAddress: foundation.address,
    campaigns: campaigns.map(({ id, escrowContractId }) => ({ id, escrowContractId })),
    needs,
  });
  return { foundation, campaigns, needs, payments, income };
}

/** La vista de ingresos a partir de un libro ya leído. */
export async function incomeViewOf(ledger: Ledger): Promise<IncomeView> {
  const balance = await fetchUsdcBalance(ledger.foundation.address);
  return buildIncomeView(ledger.campaigns, ledger.foundation, ledger.income, balance, ledger.needs);
}

/** Todo lo que ha recibido la fundación, leído de la red en este momento. */
export async function loadIncome(): Promise<IncomeView> {
  return incomeViewOf(await loadLedger());
}
