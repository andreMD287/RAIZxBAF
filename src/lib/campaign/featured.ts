import type { Campaign } from "./types";

/** Cuánto tiempo se sigue destacando una campaña que ya cumplió y entregó su aporte. */
const CELEBRATION_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * La campaña que el inicio destaca. Solo vale una en la que todavía se puede
 * participar (abierta, con su aporte ya bloqueado) o una recién cumplida, que
 * se celebra unos días. Una campaña vencida no se destaca: queda en la lista
 * de campañas anteriores.
 */
export function highlightedCampaign(campaigns: Campaign[], now: Date = new Date()): Campaign | null {
  for (const campaign of campaigns) {
    if (!campaign.matchLocked) continue;
    if (campaign.status === "open" || campaign.status === "goal_met") return campaign;
    if (campaign.status === "released") {
      const released = campaign.events.find((event) => event.kind === "match_released");
      const since = released ? now.getTime() - Date.parse(released.at) : Infinity;
      if (since < CELEBRATION_MS) return campaign;
    }
  }
  return null;
}

/** Verdadero mientras todavía se puede donar a la meta de la campaña. */
export function acceptsDonations(campaign: Pick<Campaign, "status" | "matchLocked">): boolean {
  return campaign.status === "open" && campaign.matchLocked;
}
