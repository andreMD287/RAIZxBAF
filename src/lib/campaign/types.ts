/**
 * Contrato de datos entre la lógica y la interfaz.
 * La pantalla de campaña recibe un `Campaign` y no conoce nada de la red.
 */
export type CampaignStatus =
  | "open" // contrapartida bloqueada, campaña en curso
  | "goal_met" // meta verificada, liberación en proceso
  | "released" // la fundación recibió la contrapartida
  | "expired" // venció el plazo sin cumplir la meta
  | "refunded"; // la contrapartida volvió al donante

export type CampaignEventKind =
  | "match_locked"
  | "donation"
  | "goal_verified"
  | "match_released"
  | "match_refunded";

export interface Donation {
  donor: string;
  amount: number;
  at: string;
  txUrl: string;
}

export interface CampaignEvent {
  kind: CampaignEventKind;
  at: string;
  txUrl: string;
}

export interface Campaign {
  /** Identificador de la campaña: con él se dona a ella. */
  id: string;
  title: string;
  foundationName: string;
  /** Qué financia la campaña. */
  program: string;
  asset: "USDC";
  /** Meta de la comunidad. */
  goalAmount: number;
  /** Lo que lleva la comunidad. */
  raisedAmount: number;
  /** Contrapartida bloqueada. */
  matchAmount: number;
  matchDonorName: string;
  /** Fecha ISO 8601. */
  deadline: string;
  status: CampaignStatus;
  /**
   * Verdadero cuando el aporte de contrapartida ya está dentro del contrato.
   * Una campaña recién creada no lo tiene: falta que su donante lo bloquee.
   */
  matchLocked: boolean;
  /** Enlace al contrato en el explorador; vacío mientras no exista. */
  escrowUrl: string;
  donations: Donation[];
  events: CampaignEvent[];
}

/**
 * Configuración de una campaña: solo datos públicos.
 * Las llaves privadas viven en variables de entorno, nunca aquí.
 */
export interface CampaignConfig {
  /** Identificador de la campaña. Es también el memo que deben llevar las donaciones. */
  id: string;
  title: string;
  foundationName: string;
  program: string;
  matchDonorName: string;
  /** Montos en USDC, como texto para no perder decimales. */
  goalAmount: string;
  matchAmount: string;
  startsAt: string;
  deadline: string;
  foundationAddress: string;
  matchDonorAddress: string;
  verifierAddress: string;
  resolverAddress: string;
  /** Dirección del contrato que retiene la contrapartida; null hasta crearlo. */
  escrowContractId: string | null;
  /** Acciones sobre la contrapartida, con el enlace a su transacción. */
  events: CampaignEvent[];
  /**
   * Cuándo intentó el sitio por última vez entregar o devolver el aporte por su
   * cuenta. Evita dos intentos seguidos mientras el primero sigue en curso.
   */
  settleAttemptAt?: string;
}
