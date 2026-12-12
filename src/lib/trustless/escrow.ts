import type { Keypair } from "@stellar/stellar-sdk";
import type { CampaignConfig } from "../campaign/types";
import { USDC_ISSUER } from "../stellar/network";
import { signAndSend, type SentTransaction, type TrustlessClient } from "./client";

/** La contrapartida tiene un único hito: que la comunidad cumpla la meta. */
const GOAL_MILESTONE = "0";

const SINGLE_RELEASE = "/escrow/single-release";

/**
 * Reparto de roles del contrato:
 * - el verificador confirma la meta y libera el aporte;
 * - la fundación es quien recibe;
 * - un tercero (resolver) es el único que puede devolver el aporte al donante.
 */
function rolesFor(config: CampaignConfig) {
  return {
    approver: config.verifierAddress,
    serviceProvider: config.verifierAddress,
    releaseSigner: config.verifierAddress,
    platformAddress: config.verifierAddress,
    disputeResolver: config.resolverAddress,
    receiver: config.foundationAddress,
  };
}

interface DeployResponse {
  contractId?: string;
}

/** Crea el contrato que retendrá la contrapartida. Devuelve su dirección. */
export async function deployMatchEscrow(
  client: TrustlessClient,
  config: CampaignConfig,
  deployer: Keypair,
): Promise<SentTransaction<DeployResponse> & { contractId: string }> {
  const sent = await signAndSend<DeployResponse>(
    client,
    "/deployer/single-release",
    {
      signer: deployer.publicKey(),
      engagementId: config.id,
      title: config.title,
      description: `Contrapartida de ${config.matchAmount} USDC para ${config.foundationName}`,
      roles: rolesFor(config),
      amount: Number(config.matchAmount),
      platformFee: 0,
      milestones: [
        {
          description:
            `La comunidad dona ${config.goalAmount} USDC a la fundación ` +
            `antes de ${config.deadline}`,
        },
      ],
      // La API identifica el token por la cuenta que lo emite, no por su contrato.
      trustline: { address: USDC_ISSUER, symbol: "USDC" },
    },
    deployer,
  );
  const contractId = sent.response.contractId;
  if (!contractId) {
    throw new Error("El contrato se envió pero la respuesta no trae su dirección");
  }
  return { ...sent, contractId };
}

/** El donante bloquea su aporte dentro del contrato. */
export function fundMatchEscrow(
  client: TrustlessClient,
  contractId: string,
  amount: string,
  donor: Keypair,
): Promise<SentTransaction> {
  return signAndSend(
    client,
    `${SINGLE_RELEASE}/fund-escrow`,
    { contractId, signer: donor.publicKey(), amount: Number(amount) },
    donor,
  );
}

export interface ReleaseResult {
  /** Transacción en la que el verificador deja constancia de la meta cumplida. */
  verified: SentTransaction;
  released: SentTransaction;
}

/**
 * Meta cumplida: el verificador registra la evidencia en el contrato,
 * aprueba el hito y libera el aporte a la fundación.
 */
export async function releaseMatch(
  client: TrustlessClient,
  contractId: string,
  evidence: string,
  verifier: Keypair,
): Promise<ReleaseResult> {
  const address = verifier.publicKey();

  await signAndSend(
    client,
    `${SINGLE_RELEASE}/change-milestone-status`,
    {
      contractId,
      milestoneIndex: GOAL_MILESTONE,
      newEvidence: evidence,
      newStatus: "completed",
      serviceProvider: address,
    },
    verifier,
  );
  const verified = await signAndSend(
    client,
    `${SINGLE_RELEASE}/approve-milestone`,
    { contractId, milestoneIndex: GOAL_MILESTONE, approver: address },
    verifier,
  );
  const released = await signAndSend(
    client,
    `${SINGLE_RELEASE}/release-funds`,
    { contractId, releaseSigner: address },
    verifier,
  );
  return { verified, released };
}

/**
 * Plazo vencido sin cumplir la meta: el verificador abre la disputa
 * y el resolver devuelve todo el aporte al donante.
 */
export async function refundMatch(
  client: TrustlessClient,
  config: CampaignConfig,
  contractId: string,
  verifier: Keypair,
  resolver: Keypair,
): Promise<SentTransaction> {
  await signAndSend(
    client,
    `${SINGLE_RELEASE}/dispute-escrow`,
    { contractId, signer: verifier.publicKey() },
    verifier,
  );
  return signAndSend(
    client,
    `${SINGLE_RELEASE}/resolve-dispute`,
    {
      contractId,
      disputeResolver: resolver.publicKey(),
      distributions: [
        { address: config.matchDonorAddress, amount: Number(config.matchAmount) },
      ],
    },
    resolver,
  );
}
