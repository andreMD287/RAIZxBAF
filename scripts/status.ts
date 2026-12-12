/**
 * Muestra el estado de la campaña leyendo las donaciones directamente de la red.
 *
 * Uso: pnpm campaign:status [--json]
 */
import { readCampaignConfig } from "../src/lib/campaign/config";
import { loadCampaign } from "../src/lib/campaign/load";
import { decideAction, escrowStateFromEvents } from "../src/lib/campaign/status";
import { donationsSourceUrl } from "../src/lib/stellar/donations";

const ACTIONS = {
  release: "liberar la contrapartida a la fundación",
  refund: "devolver la contrapartida al donante",
  wait: "esperar",
} as const;

async function main(): Promise<void> {
  const campaign = await loadCampaign();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(campaign, null, 2));
    return;
  }

  const config = await readCampaignConfig();
  const escrow = escrowStateFromEvents(config.events);
  const action = decideAction(campaign.status, escrow);

  console.log(`Campaña ${config.id}: ${campaign.title}`);
  console.log(`Estado:        ${campaign.status}`);
  console.log(
    `Comunidad:     ${campaign.raisedAmount} de ${campaign.goalAmount} USDC ` +
      `(${campaign.donations.length} donaciones)`,
  );
  console.log(
    `Contrapartida: ${campaign.matchAmount} USDC, ` +
      (escrow.funded ? "bloqueada" : "aún sin bloquear"),
  );
  console.log(`Plazo:         ${campaign.deadline}`);
  console.log(`Verificador:   ${ACTIONS[action]}`);
  console.log(`\nFuente: ${donationsSourceUrl(config.foundationAddress)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
