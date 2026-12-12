import { readCampaignConfig } from "../campaign/config";
import { fetchUsdcBalance } from "../stellar/balance";
import { fetchPayments } from "../stellar/donations";
import { selectIncome } from "../stellar/income";
import { buildIncomeView } from "./build";
import type { IncomeView } from "./types";

/** Todo lo que ha recibido la fundación, leído de la red en este momento. */
export async function loadIncome(): Promise<IncomeView> {
  const config = await readCampaignConfig();
  const [payments, balance] = await Promise.all([
    fetchPayments(config.foundationAddress),
    fetchUsdcBalance(config.foundationAddress),
  ]);
  const income = selectIncome(payments, {
    foundationAddress: config.foundationAddress,
    campaigns: [{ id: config.id, escrowContractId: config.escrowContractId }],
  });
  return buildIncomeView(
    [config],
    { name: config.foundationName, address: config.foundationAddress },
    income,
    balance,
  );
}
