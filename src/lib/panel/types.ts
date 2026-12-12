import type { VerifierAction } from "../campaign/status";
import type { Campaign } from "../campaign/types";
import type { IncomeView } from "../income/types";
import type { NeedView } from "../needs/types";

/** Todo lo que muestra el panel de la fundación en una sola lectura. */
export interface PanelView {
  income: IncomeView;
  /** Para qué recibe donaciones la fundación; la primera es "Donde más se necesite". */
  needs: NeedView[];
  campaign: Campaign;
  /** Qué puede hacer la fundación ahora con el aporte de contrapartida. */
  nextAction: VerifierAction;
  /** Falso si al servidor le faltan llaves para mover el aporte. */
  canExecute: boolean;
}

/** Resultado de pedir que se verifique la meta. */
export interface VerifyResult {
  action: VerifierAction;
  executed: boolean;
  txUrls: string[];
}
