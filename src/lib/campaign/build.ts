import type { DonationFilter, OnChainDonation } from "../stellar/donations";
import { explorerContractUrl, explorerTxUrl } from "../stellar/network";
import { stroopsToNumber, sumStroops, toStroops } from "./money";
import { deriveStatus, type EscrowState } from "./status";
import type { Campaign, CampaignConfig, CampaignEvent, Donation } from "./types";

/** Qué pagos cuentan para esta campaña. */
export function donationFilterFor(config: CampaignConfig): DonationFilter {
  return {
    foundationAddress: config.foundationAddress,
    memo: config.id,
    startsAt: new Date(config.startsAt),
    deadline: new Date(config.deadline),
    excludedDonors: [config.foundationAddress, config.matchDonorAddress],
  };
}

/** GABC…WXYZ: suficiente para reconocer la cuenta sin llenar la pantalla. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

const byDateAsc = (a: { at: string }, b: { at: string }) =>
  new Date(a.at).getTime() - new Date(b.at).getTime();

/** Arma lo que ve la interfaz a partir de la configuración y de lo leído en la red. */
export function buildCampaign(
  config: CampaignConfig,
  onChainDonations: OnChainDonation[],
  escrow: EscrowState,
  now: Date = new Date(),
): Campaign {
  const raised = sumStroops(onChainDonations.map((d) => d.amount));

  const donations: Donation[] = onChainDonations
    .map((d) => ({
      donor: shortAddress(d.donor),
      amount: stroopsToNumber(d.amount),
      at: d.at,
      txUrl: explorerTxUrl(d.txHash),
    }))
    .sort(byDateAsc)
    .reverse();

  const donationEvents: CampaignEvent[] = onChainDonations.map((d) => ({
    kind: "donation",
    at: d.at,
    txUrl: explorerTxUrl(d.txHash),
  }));

  return {
    title: config.title,
    foundationName: config.foundationName,
    program: config.program,
    asset: "USDC",
    goalAmount: Number(config.goalAmount),
    raisedAmount: stroopsToNumber(raised),
    matchAmount: Number(config.matchAmount),
    matchDonorName: config.matchDonorName,
    deadline: config.deadline,
    status: deriveStatus({
      raised,
      goal: toStroops(config.goalAmount),
      deadline: new Date(config.deadline),
      now,
      escrow,
    }),
    escrowUrl: config.escrowContractId
      ? explorerContractUrl(config.escrowContractId)
      : "",
    donations,
    events: [...config.events, ...donationEvents].sort(byDateAsc),
  };
}
