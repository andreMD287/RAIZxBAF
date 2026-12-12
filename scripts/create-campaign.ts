/**
 * Bloquea la contrapartida: crea el contrato y el donante deposita su aporte.
 * A partir de aquí el dinero solo sale por la regla de la campaña.
 *
 * Uso: pnpm campaign:create
 */
import {
  readCampaignConfig,
  withEvent,
  writeCampaignConfig,
} from "../src/lib/campaign/config";
import { explorerContractUrl, explorerTxUrl } from "../src/lib/stellar/network";
import { createTrustlessClient } from "../src/lib/trustless/client";
import { deployMatchEscrow, fundMatchEscrow } from "../src/lib/trustless/escrow";
import { ENV_FILE, loadEnvFile, walletFromEnv } from "./lib/env";

async function main(): Promise<void> {
  loadEnvFile();
  const apiKey = process.env.TRUSTLESS_API_KEY;
  if (!apiKey) {
    throw new Error(`Falta TRUSTLESS_API_KEY en ${ENV_FILE}.`);
  }

  let config = await readCampaignConfig();
  if (config.events.some((event) => event.kind === "match_locked")) {
    throw new Error(`La contrapartida de ${config.id} ya está bloqueada.`);
  }

  const client = createTrustlessClient(apiKey);
  const donor = walletFromEnv("MATCH_DONOR");

  // Si el contrato ya existe pero el depósito falló, se retoma desde el depósito.
  if (!config.escrowContractId) {
    const deployed = await deployMatchEscrow(client, config, donor);
    config = { ...config, escrowContractId: deployed.contractId };
    await writeCampaignConfig(config);
    console.log(`Contrato creado: ${explorerContractUrl(deployed.contractId)}`);
  }

  const funded = await fundMatchEscrow(
    client,
    config.escrowContractId!,
    config.matchAmount,
    donor,
  );
  const txUrl = explorerTxUrl(funded.hash);
  await writeCampaignConfig(
    withEvent(config, { kind: "match_locked", at: new Date().toISOString(), txUrl }),
  );
  console.log(`Contrapartida de ${config.matchAmount} USDC bloqueada: ${txUrl}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
