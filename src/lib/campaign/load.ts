import { fetchDonations } from "../stellar/donations";
import { buildCampaign, donationFilterFor } from "./build";
import { readCampaignConfig } from "./config";
import { escrowStateFromEvents } from "./status";
import type { Campaign } from "./types";

/**
 * Estado actual de una campaña, leyendo las donaciones directamente de la red.
 * Sin identificador devuelve la que el sitio muestra primero.
 */
export async function loadCampaign(now: Date = new Date(), id?: string): Promise<Campaign> {
  const config = await readCampaignConfig(id);
  const donations = await fetchDonations(donationFilterFor(config));
  return buildCampaign(config, donations, escrowStateFromEvents(config.events), now);
}
