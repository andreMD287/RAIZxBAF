import { fetchDonations } from "../stellar/donations";
import { buildCampaign, donationFilterFor } from "./build";
import { readCampaignConfig } from "./config";
import { escrowStateFromEvents } from "./status";
import type { Campaign } from "./types";

/** Estado actual de la campaña, leyendo las donaciones directamente de la red. */
export async function loadCampaign(now: Date = new Date()): Promise<Campaign> {
  const config = await readCampaignConfig();
  const donations = await fetchDonations(donationFilterFor(config));
  return buildCampaign(config, donations, escrowStateFromEvents(config.events), now);
}
