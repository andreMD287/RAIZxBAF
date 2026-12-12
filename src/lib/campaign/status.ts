import type { CampaignEvent, CampaignStatus } from "./types";

/** Lo que le pasó a la contrapartida dentro del contrato. */
export interface EscrowState {
  /** El aporte ya está bloqueado en el contrato. */
  funded: boolean;
  /** El aporte se entregó a la fundación. */
  released: boolean;
  /** El aporte se devolvió al donante. */
  refunded: boolean;
}

export const EMPTY_ESCROW: EscrowState = {
  funded: false,
  released: false,
  refunded: false,
};

export function escrowStateFromEvents(events: CampaignEvent[]): EscrowState {
  const has = (kind: CampaignEvent["kind"]) =>
    events.some((event) => event.kind === kind);
  return {
    funded: has("match_locked"),
    released: has("match_released"),
    refunded: has("match_refunded"),
  };
}

export interface StatusInput {
  /** Donado por la comunidad dentro del plazo, en stroops. */
  raised: bigint;
  goal: bigint;
  deadline: Date;
  now: Date;
  escrow: EscrowState;
}

/**
 * `raised` solo incluye donaciones hechas antes del plazo, así que una meta
 * cumplida a tiempo sigue cumplida aunque el verificador corra después.
 */
export function deriveStatus(input: StatusInput): CampaignStatus {
  const { raised, goal, deadline, now, escrow } = input;
  if (escrow.released) return "released";
  if (escrow.refunded) return "refunded";
  if (raised >= goal) return "goal_met";
  if (now.getTime() > deadline.getTime()) return "expired";
  return "open";
}

export type VerifierAction = "release" | "refund" | "wait";

/** Qué debe hacer el verificador con la contrapartida en este momento. */
export function decideAction(
  status: CampaignStatus,
  escrow: EscrowState,
): VerifierAction {
  if (!escrow.funded) return "wait";
  if (status === "goal_met") return "release";
  if (status === "expired") return "refund";
  return "wait";
}
