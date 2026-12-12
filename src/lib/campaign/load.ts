import { fetchDonations, fetchPayments, selectDonations, type HorizonPayment } from "../stellar/donations";
import { buildCampaign, donationFilterFor } from "./build";
import { readCampaignConfig, readCampaigns } from "./config";
import { escrowStateFromEvents } from "./status";
import { siteOrder } from "./store";
import type { Campaign, CampaignConfig } from "./types";

/**
 * Estado actual de una campaña, leyendo las donaciones directamente de la red.
 * Sin identificador devuelve la que el sitio muestra primero.
 */
export async function loadCampaign(now: Date = new Date(), id?: string): Promise<Campaign> {
  const config = await readCampaignConfig(id);
  const donations = await fetchDonations(donationFilterFor(config));
  return buildCampaign(config, donations, escrowStateFromEvents(config.events), now);
}

/** Una campaña a partir de los pagos de la fundación ya leídos. */
export function campaignFromPayments(
  config: CampaignConfig,
  payments: HorizonPayment[],
  now: Date = new Date(),
): Campaign {
  const donations = selectDonations(payments, donationFilterFor(config));
  return buildCampaign(config, donations, escrowStateFromEvents(config.events), now);
}

/** Todas las campañas en el orden del sitio, a partir de pagos ya leídos. */
export function campaignsFromPayments(
  configs: CampaignConfig[],
  payments: HorizonPayment[],
  now: Date = new Date(),
): Campaign[] {
  return siteOrder(configs, now).map((config) => campaignFromPayments(config, payments, now));
}

/**
 * Todas las campañas en el orden del sitio. Los pagos de la fundación se leen
 * una sola vez y sirven para todas.
 */
export async function loadCampaigns(now: Date = new Date()): Promise<Campaign[]> {
  const configs = await readCampaigns();
  if (configs.length === 0) return [];
  const payments = await fetchPayments(configs[0].foundationAddress);
  return campaignsFromPayments(configs, payments, now);
}
