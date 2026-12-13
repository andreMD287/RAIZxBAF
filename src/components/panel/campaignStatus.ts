import type { Campaign, CampaignStatus } from "@/lib/campaign/types";

/**
 * El nombre de cada estado de una campaña y su color. Se usa en todo el panel
 * para que una misma campaña no se llame de dos maneras según la sección.
 */

interface StatusTag {
  text: string;
  /** Clase de fondo de la paleta. */
  color: string;
}

const STATUS: Record<CampaignStatus, StatusTag> = {
  open: { text: "Abierta", color: "bg-palette-3" },
  goal_met: { text: "Meta cumplida", color: "bg-palette-2" },
  released: { text: "Aporte entregado", color: "bg-palette-2" },
  expired: { text: "Plazo vencido", color: "bg-card" },
  refunded: { text: "Aporte devuelto", color: "bg-card" },
};

/** Recién creada: todavía falta que su donante deje el aporte en custodia. */
const WAITING: StatusTag = { text: "Esperando el aporte", color: "bg-palette-1" };

export function campaignStatusTag(campaign: Pick<Campaign, "status" | "matchLocked">): StatusTag {
  return campaign.status === "open" && !campaign.matchLocked ? WAITING : STATUS[campaign.status];
}
