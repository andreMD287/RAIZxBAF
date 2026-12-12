/**
 * Prueba de humo del contrato: recorre el camino completo de la contrapartida
 * (crear, bloquear, verificar y entregar) con 1 USDC en un contrato aparte,
 * sin tocar la campaña real. Sirve para confirmar que la liberación funciona
 * antes de que la comunidad cumpla la meta.
 *
 * Uso: pnpm escrow:smoke
 */
import { readCampaignConfig } from "../src/lib/campaign/config";
import { explorerContractUrl, explorerTxUrl } from "../src/lib/stellar/network";
import { createTrustlessClient } from "../src/lib/trustless/client";
import { deployMatchEscrow, fundMatchEscrow, releaseMatch } from "../src/lib/trustless/escrow";
import { ENV_FILE, loadEnvFile, walletFromEnv } from "./lib/env";

const SMOKE_AMOUNT = "1";

async function main(): Promise<void> {
  loadEnvFile();
  const apiKey = process.env.TRUSTLESS_API_KEY;
  if (!apiKey) {
    throw new Error(`Falta TRUSTLESS_API_KEY en ${ENV_FILE}.`);
  }

  const campaign = await readCampaignConfig();
  // Mismo reparto de roles que la campaña, pero con otro identificador y otro monto.
  const config = {
    ...campaign,
    id: `${campaign.id}-PRUEBA-${Date.now()}`,
    title: `Prueba de ${campaign.title}`,
    goalAmount: SMOKE_AMOUNT,
    matchAmount: SMOKE_AMOUNT,
    escrowContractId: null,
    events: [],
  };

  const client = createTrustlessClient(apiKey);
  const donor = walletFromEnv("MATCH_DONOR");
  const verifier = walletFromEnv("VERIFIER");

  const deployed = await deployMatchEscrow(client, config, donor);
  console.log(`1. Contrato creado:   ${explorerContractUrl(deployed.contractId)}`);

  const funded = await fundMatchEscrow(client, deployed.contractId, SMOKE_AMOUNT, donor);
  console.log(`2. Aporte bloqueado:  ${explorerTxUrl(funded.hash)}`);

  const { verified, released } = await releaseMatch(
    client,
    deployed.contractId,
    "Prueba de humo: meta simulada",
    verifier,
  );
  console.log(`3. Meta verificada:   ${explorerTxUrl(verified.hash)}`);
  console.log(`4. Aporte entregado:  ${explorerTxUrl(released.hash)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
