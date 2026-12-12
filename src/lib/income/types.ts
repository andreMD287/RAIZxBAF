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
    fromOther: number;
    donors: number;
    count: number;
  };
  /** Del más reciente al más antiguo. */
  items: IncomeItem[];
}
