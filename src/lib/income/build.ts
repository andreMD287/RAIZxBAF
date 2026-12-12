import { shortAddress } from "../campaign/format";
import { stroopsToNumber } from "../campaign/money";
import type { CampaignConfig } from "../campaign/types";
import type { Need } from "../needs/types";
import { summarizeIncome, type Income } from "../stellar/income";
import { explorerAccountUrl, explorerTxUrl } from "../stellar/network";
import type { IncomeItem, IncomeView } from "./types";

/** Arma lo que ve la interfaz a partir de los ingresos leídos en la red. */
export function buildIncomeView(
  campaigns: CampaignConfig[],
  foundation: { name: string; address: string },
  income: Income[],
  balance: bigint,
  needs: Pick<Need, "id" | "title">[] = [],
): IncomeView {
  const titles = new Map(campaigns.map((campaign) => [campaign.id, campaign.title]));
  const needTitles = new Map(needs.map((need) => [need.id, need.title]));
  const summary = summarizeIncome(income);

  const items: IncomeItem[] = income
    .map((entry) => ({
      kind: entry.kind,
      from: entry.from,
      fromShort: shortAddress(entry.from),
      amount: stroopsToNumber(entry.amount),
      at: entry.at,
      txHash: entry.txHash,
      txUrl: explorerTxUrl(entry.txHash),
      campaignId: entry.campaignId,
      campaignTitle: entry.campaignId ? (titles.get(entry.campaignId) ?? null) : null,
      needId: entry.needId,
      needTitle: entry.needId ? (needTitles.get(entry.needId) ?? null) : null,
    }))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return {
    asset: "USDC",
    foundationName: foundation.name,
    foundationUrl: explorerAccountUrl(foundation.address),
    balance: stroopsToNumber(balance),
    summary: {
      total: stroopsToNumber(summary.total),
      fromCampaigns: stroopsToNumber(summary.fromCampaigns),
      fromMatch: stroopsToNumber(summary.fromMatch),
      fromNeeds: stroopsToNumber(summary.fromNeeds),
      fromGeneral: stroopsToNumber(summary.fromGeneral),
      fromOther: stroopsToNumber(summary.fromOther),
      donors: summary.donors,
      count: summary.count,
    },
    items,
  };
}
