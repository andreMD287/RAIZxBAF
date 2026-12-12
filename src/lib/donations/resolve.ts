import { readCampaignConfig, readCampaigns, readNeeds } from "../campaign/config";
import { loadCampaign } from "../campaign/load";
import { DonationError, type DonationTarget } from "../stellar/donation-tx";
import { findDestination, targetFor, type Destination } from "./destination";

export interface ResolvedDonation {
  destination: Destination;
  target: DonationTarget;
}

/**
 * Convierte el destino que pidió el donante en el pago que debe firmar.
 * Una campaña solo recibe para su meta mientras está abierta y con su aporte
 * ya bloqueado; eso se lee de la red.
 */
export async function resolveDonation(raw: unknown): Promise<ResolvedDonation> {
  const [campaigns, needs, featured] = await Promise.all([
    readCampaigns(),
    readNeeds(),
    readCampaignConfig(),
  ]);
  const destination = findDestination(raw, { campaigns, needs, featured });
  if (destination.kind === "campaign") {
    const campaign = await loadCampaign(new Date(), destination.id);
    if (!campaign.matchLocked && campaign.status === "open") {
      throw new DonationError(
        "destination_closed",
        "Esta campaña todavía no recibe donaciones: falta que su donante bloquee el aporte de contrapartida. Mientras tanto puedes donar a una necesidad o donde más se necesite.",
      );
    }
    if (campaign.status !== "open") {
      throw new DonationError(
        "destination_closed",
        "Esta campaña ya no está recibiendo donaciones para la meta. Puedes donar a una necesidad o donde más se necesite.",
      );
    }
  }
  return { destination, target: targetFor(destination, featured.foundationAddress) };
}
