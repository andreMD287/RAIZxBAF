import { netOfEscrowFee } from "../trustless/fee";
import type { Campaign } from "./types";

/**
 * Reglas del medidor de la campaña, separadas de la pantalla para poder probarlas:
 * en qué está el aporte de contrapartida y en qué tramos se dibuja lo donado.
 */

/** En qué está el aporte de contrapartida. */
export type MatchState = "pending" | "locked" | "releasing" | "released" | "expired" | "refunded";

export function matchStateOf(campaign: Pick<Campaign, "status" | "matchLocked">): MatchState {
  switch (campaign.status) {
    case "open":
      // Que exista la custodia no basta: el aporte está bloqueado cuando su donante ya lo puso.
      return campaign.matchLocked ? "locked" : "pending";
    case "goal_met":
      return "releasing";
    case "released":
      return "released";
    case "expired":
      return "expired";
    case "refunded":
      return "refunded";
  }
}

/** Más tramos que estos ya no se distinguen: se dibuja un solo relleno. */
export const MAX_SEGMENTS = 30;

/** Diferencia tolerada entre la suma de la lista y el total, por redondeo. */
const ROUNDING_TOLERANCE = 0.005;

export interface Segment {
  key: string;
  amount: number;
}

/**
 * Un tramo por donación, en el orden en que llegaron. Si la lista no explica
 * todo lo recaudado (o son demasiadas), se dibuja un solo tramo con el total,
 * para que la barra nunca muestre menos de lo que la comunidad donó.
 */
export function segmentsOf(campaign: Pick<Campaign, "donations" | "raisedAmount">): Segment[] {
  const { donations, raisedAmount } = campaign;
  const listed = donations.reduce((sum, donation) => sum + donation.amount, 0);
  const complete = Math.abs(listed - raisedAmount) < ROUNDING_TOLERANCE;
  if (donations.length === 0 || donations.length > MAX_SEGMENTS || !complete) {
    return raisedAmount > 0 ? [{ key: "total", amount: raisedAmount }] : [];
  }
  return [...donations]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .map((donation) => ({ key: donation.txUrl, amount: donation.amount }));
}

/** Avance de la meta de la comunidad, de 0 a 100. Pasarse de la meta no pasa de 100. */
export function progressOf(campaign: Pick<Campaign, "goalAmount" | "raisedAmount">): number {
  if (campaign.goalAmount <= 0) return 0;
  return Math.min(100, Math.max(0, (campaign.raisedAmount / campaign.goalAmount) * 100));
}

/**
 * Lo que recibe la fundación en total si la comunidad cumple la meta:
 * las donaciones completas más el aporte, menos la comisión de la custodia.
 */
export function totalIfGoalMet(campaign: Pick<Campaign, "goalAmount" | "matchAmount">): number {
  return campaign.goalAmount + netOfEscrowFee(campaign.matchAmount);
}
