import type { CampaignConfig } from "../campaign/types";
import { GENERAL_ID, type Need } from "../needs/types";
import { campaignTarget, DonationError, type DonationTarget } from "../stellar/donation-tx";

/** A qué puede ir una donación. */
export type Destination =
  | { kind: "campaign"; id: string; title: string; config: CampaignConfig }
  | { kind: "need"; id: string; title: string }
  | { kind: "general"; id: typeof GENERAL_ID; title: string };

export interface DestinationSource {
  campaigns: CampaignConfig[];
  needs: Need[];
  /** La campaña que recibe la donación cuando no se dice un destino. */
  featured: CampaignConfig;
}

/** Lo que el donante escribió o eligió, sin espacios y en mayúsculas como los identificadores. */
export function cleanDestination(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim().toUpperCase();
  return value === "" ? null : value;
}

/**
 * Encuentra el destino pedido. Sin destino es la campaña destacada, como antes
 * de que existieran las necesidades. Una necesidad en pausa no recibe donaciones.
 */
export function findDestination(raw: unknown, source: DestinationSource): Destination {
  const id = cleanDestination(raw);
  if (id === null) {
    const { featured } = source;
    return { kind: "campaign", id: featured.id, title: featured.title, config: featured };
  }
  if (id === GENERAL_ID) {
    return { kind: "general", id: GENERAL_ID, title: "Donde más se necesite" };
  }
  const campaign = source.campaigns.find((item) => item.id === id);
  if (campaign) {
    return { kind: "campaign", id: campaign.id, title: campaign.title, config: campaign };
  }
  const need = source.needs.find((item) => item.id === id);
  if (!need) {
    throw new DonationError(
      "unknown_destination",
      "No encontramos a qué quieres donar. Vuelve a elegirlo en la lista.",
    );
  }
  if (!need.active) {
    throw new DonationError(
      "destination_closed",
      `"${need.title}" no está recibiendo donaciones por ahora. Puedes donar a otra necesidad o donde más se necesite.`,
    );
  }
  return { kind: "need", id: need.id, title: need.title };
}

/**
 * El pago que corresponde a un destino. A una campaña no puede donar quien
 * puso la contrapartida; a una necesidad o en general, cualquiera menos la fundación.
 */
export function targetFor(destination: Destination, foundationAddress: string): DonationTarget {
  if (destination.kind === "campaign") return campaignTarget(destination.config);
  return {
    foundationAddress,
    memo: destination.id,
    excludedDonors: [foundationAddress],
  };
}
