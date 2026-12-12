import type { IncomeKind } from "../stellar/income";

/**
 * Lo que muestran la página de transparencia, "Mis donaciones" y el panel
 * de la fundación. Los montos ya vienen listos para mostrar.
 */
export interface IncomeItem {
  kind: IncomeKind;
  /** Billetera o contrato que envió el dinero, completo y abreviado. */
  from: string;
  fromShort: string;
  amount: number;
  at: string;
  txHash: string;
  txUrl: string;
  campaignId: string | null;
  /** Nombre de la campaña; null si el ingreso no pertenece a ninguna. */
  campaignTitle: string | null;
  needId: string | null;
  /** Nombre de la necesidad; null si el ingreso no es para ninguna. */
  needTitle: string | null;
}

export interface IncomeView {
  asset: "USDC";
  foundationName: string;
  /** Cuenta de la fundación en un explorador público. */
  foundationUrl: string;
  /** USDC que la fundación tiene disponible en este momento. */
  balance: number;
  summary: {
    total: number;
    fromCampaigns: number;
    fromMatch: number;
    /** Donaciones para una necesidad concreta. */
    fromNeeds: number;
    /** Donaciones sin destino: la fundación decide en qué usarlas. */
    fromGeneral: number;
    /** USDC que llegó desde contratos que no son de ninguna campaña. */
    fromOther: number;
    donors: number;
    count: number;
  };
  /** Del más reciente al más antiguo. */
  items: IncomeItem[];
}
