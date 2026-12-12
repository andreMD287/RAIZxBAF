import type { Keypair } from "@stellar/stellar-sdk";
import { buildCampaign, donationFilterFor } from "../campaign/build";
import { readCampaignConfig, withEvent, writeCampaignConfig } from "../campaign/config";
import { stroopsToAmount, sumStroops } from "../campaign/money";
import {
  decideAction,
  escrowStateFromEvents,
  type VerifierAction,
} from "../campaign/status";
import type { CampaignStatus } from "../campaign/types";
import { donationsSourceUrl, fetchDonations } from "../stellar/donations";
import { explorerTxUrl } from "../stellar/network";
import { createTrustlessClient } from "../trustless/client";
import { refundMatch, releaseMatch } from "../trustless/escrow";

export interface VerifierKeys {
  apiKey: string;
  verifier: Keypair;
  resolver: Keypair;
}

export interface VerifierReport {
  status: CampaignStatus;
  action: VerifierAction;
  raised: string;
  goal: string;
  donations: number;
  /** Falso si solo se calculó qué habría que hacer. */
  executed: boolean;
  txUrls: string[];
}

/**
 * Lee la meta en la red y, si corresponde, mueve la contrapartida.
 * Sin llaves solo informa lo que haría: nunca firma nada.
 */
export async function runVerifier(
  keys: VerifierKeys | null,
  now: Date = new Date(),
): Promise<VerifierReport> {
  const config = await readCampaignConfig();
  const donations = await fetchDonations(donationFilterFor(config));
  const escrow = escrowStateFromEvents(config.events);
  const { status } = buildCampaign(config, donations, escrow, now);
  const action = decideAction(status, escrow);
  const raised = stroopsToAmount(sumStroops(donations.map((d) => d.amount)));

  const report: VerifierReport = {
    status,
    action,
    raised,
    goal: config.goalAmount,
    donations: donations.length,
    executed: false,
    txUrls: [],
  };

  if (!keys || action === "wait" || !config.escrowContractId) return report;

  const client = createTrustlessClient(keys.apiKey);
  const at = now.toISOString();

  if (action === "release") {
    const evidence =
      `Recaudado ${raised} de ${config.goalAmount} USDC en ${donations.length} donaciones ` +
      `con memo ${config.id}. Fuente: ${donationsSourceUrl(config.foundationAddress)}`;
    const { verified, released } = await releaseMatch(
      client,
      config.escrowContractId,
      evidence,
      keys.verifier,
    );
    const verifiedUrl = explorerTxUrl(verified.hash);
    const releasedUrl = explorerTxUrl(released.hash);
    let updated = withEvent(config, { kind: "goal_verified", at, txUrl: verifiedUrl });
    updated = withEvent(updated, { kind: "match_released", at, txUrl: releasedUrl });
    await writeCampaignConfig(updated);
    return { ...report, status: "released", executed: true, txUrls: [verifiedUrl, releasedUrl] };
  }

  const refunded = await refundMatch(
    client,
    config,
    config.escrowContractId,
    keys.verifier,
    keys.resolver,
  );
  const refundedUrl = explorerTxUrl(refunded.hash);
  await writeCampaignConfig(
    withEvent(config, { kind: "match_refunded", at, txUrl: refundedUrl }),
  );
  return { ...report, status: "refunded", executed: true, txUrls: [refundedUrl] };
}
